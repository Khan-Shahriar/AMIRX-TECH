import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  NotFoundException,
  Post,
  Query,
  type RawBodyRequest,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PaginationQueryDto, resolvePagination } from '../../common/dto/pagination.dto';
import { loadEnv } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { generateRandomToken } from '../auth/password.util';
import { CurrentUser, Public, RequirePermissions, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class OrderLineDto {
  @IsString()
  productId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  items!: OrderLineDto[];
}

class SandboxWebhookDto {
  @IsString()
  eventId!: string;

  @IsString()
  orderId!: string;

  @IsIn(['paid', 'failed'])
  status!: 'paid' | 'failed';
}

const WEBHOOK_MAX_CLOCK_SKEW_SECONDS = 300;

@ApiTags('Commerce')
@Controller('commerce')
export class CommerceController {
  private readonly env = loadEnv();

  constructor(private readonly prisma: PrismaService) {}

  @Get('orders/mine')
  listCustomerOrders(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.order.findMany({
      where: { customerId: user.id },
      include: { items: { include: { product: true } }, invoice: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  @Get('subscriptions/mine')
  listCustomerSubscriptions(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.subscription.findMany({
      where: { customerId: user.id },
      include: { plan: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  @Post('orders')
  async createSandboxOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateOrderDto
  ) {
    if (dto.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    // Aggregate quantities for duplicate productId lines so product lookup,
    // price calculation, and order line items remain consistent.
    const quantityByProduct = new Map<string, number>();
    for (const item of dto.items) {
      quantityByProduct.set(
        item.productId,
        (quantityByProduct.get(item.productId) ?? 0) + item.quantity
      );
    }
    const aggregatedItems = Array.from(quantityByProduct.entries()).map(
      ([productId, quantity]) => ({ productId, quantity })
    );

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: aggregatedItems.map((i) => i.productId) },
        status: 'PUBLISHED',
      },
    });
    if (products.length !== aggregatedItems.length) {
      throw new NotFoundException('One or more products were not found');
    }

    const priceMap = new Map(products.map((p) => [p.id, p.priceCents]));
    const totalCents = aggregatedItems.reduce(
      (sum, i) => sum + (priceMap.get(i.productId) ?? 0) * i.quantity,
      0
    );

    const order = await this.prisma.order.create({
      data: {
        customerId: user.id,
        totalCents,
        status: 'PENDING',
        items: {
          create: aggregatedItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            priceCents: priceMap.get(i.productId) ?? 0,
          })),
        },
      },
      include: { items: true },
    });

    return {
      mode: this.env.PAYMENT_MODE,
      order,
    };
  }

  /**
   * Idempotent webhook handler requiring HMAC-SHA256 signature over
   * `${x-amrix-timestamp}.${rawBody}` (with ±300s replay window).
   * Never trusts frontend payment success claims.
   */
  @Public()
  @Post('payments/webhook')
  async handleWebhook(
    @Headers('x-amrix-signature') signature: string | undefined,
    @Headers('x-amrix-timestamp') timestamp: string | undefined,
    @Req() req: RawBodyRequest<FastifyRequest>,
    @Body() dto: SandboxWebhookDto
  ) {
    const rawBody = req.rawBody;
    if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
      throw new BadRequestException('Raw request body is required');
    }

    if (!timestamp || !/^\d+$/.test(timestamp)) {
      throw new UnauthorizedException('Invalid webhook timestamp');
    }
    const parsedTimestamp = Number(timestamp);
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (
      !Number.isSafeInteger(parsedTimestamp) ||
      Math.abs(nowSeconds - parsedTimestamp) > WEBHOOK_MAX_CLOCK_SKEW_SECONDS
    ) {
      throw new UnauthorizedException('Stale webhook timestamp');
    }

    const expected = createHmac('sha256', this.env.PAYMENT_WEBHOOK_SECRET)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest('hex');

    if (
      !signature ||
      signature.length !== expected.length ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const existingEvent = await this.prisma.payment.findUnique({
      where: { providerEventId: dto.eventId },
    });
    if (existingEvent) {
      return { deduplicated: true };
    }

    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.create({
          data: {
            orderId: order.id,
            provider: this.env.PAYMENT_MODE,
            providerEventId: dto.eventId,
            amountCents: order.totalCents,
            currency: order.currency,
            status: dto.status,
          },
        });

        if (dto.status === 'paid') {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'PAID' },
          });
          await tx.invoice.create({
            data: {
              orderId: order.id,
              invoiceNumber: `INV-${Date.now()}-${order.id.slice(-4).toUpperCase()}`,
              amountCents: order.totalCents,
              currency: order.currency,
            },
          });
          for (const item of order.items) {
            await tx.license.create({
              data: {
                customerId: order.customerId,
                productId: item.productId,
                licenseKey: `AMX-${generateRandomToken(8).toUpperCase()}`,
                status: 'ACTIVE',
              },
            });
          }
        } else {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'FAILED' },
          });
        }
      });
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        (err as { code?: string }).code === 'P2002'
      ) {
        const duplicateEvent = await this.prisma.payment.findUnique({
          where: { providerEventId: dto.eventId },
        });
        if (duplicateEvent) {
          return { deduplicated: true };
        }
      }
      throw err;
    }

    return { processed: true };
  }

  @Roles('administrator')
  @RequirePermissions('orders:manage')
  @Get('orders')
  listAllOrders(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.order.findMany({
      include: { items: true, invoice: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }
}
