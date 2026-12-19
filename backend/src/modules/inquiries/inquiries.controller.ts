import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsEmail, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { PaginationQueryDto, resolvePagination } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, Public, RequirePermissions, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class CreateInquiryDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  divisionSlug?: string;

  @IsOptional()
  @IsString()
  serviceTitle?: string;

  @IsString()
  @MinLength(5)
  summary!: string;
}

class CreateQuotationDto {
  @IsInt()
  @Min(0)
  amountCents!: number;

  @IsString()
  scopeNotes!: string;
}

@ApiTags('Inquiries')
@Controller('inquiries')
export class InquiriesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  @Public()
  @Post()
  async submitInquiry(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Body() dto: CreateInquiryDto
  ) {
    return this.prisma.inquiry.create({
      data: {
        userId: user?.id ?? null,
        name: dto.name.trim(),
        email: dto.email.trim().toLowerCase(),
        divisionSlug: dto.divisionSlug ?? null,
        serviceTitle: dto.serviceTitle ?? null,
        summary: dto.summary.trim(),
      },
    });
  }

  @Get('mine')
  listOwnInquiries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.inquiry.findMany({
      where: { userId: user.id },
      include: { quotations: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  @Roles('project-manager', 'administrator')
  @RequirePermissions('projects:manage:assigned')
  @Get()
  listAllInquiries(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.inquiry.findMany({
      include: { quotations: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  @Roles('project-manager', 'administrator')
  @RequirePermissions('projects:manage:assigned')
  @Post(':id/quotations')
  async createQuotation(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') inquiryId: string,
    @Body() dto: CreateQuotationDto
  ) {
    const quotation = await this.prisma.$transaction(async (tx) => {
      const q = await tx.quotation.create({
        data: {
          inquiryId,
          amountCents: dto.amountCents,
          scopeNotes: dto.scopeNotes,
          status: 'SENT',
        },
      });
      await tx.inquiry.update({
        where: { id: inquiryId },
        data: { status: 'QUOTED' },
      });
      return q;
    });

    await this.audit.log({
      actorId: actor.id,
      action: 'CREATE_QUOTATION',
      targetType: 'Quotation',
      targetId: quotation.id,
    });
    return quotation;
  }

  @Post('quotations/:quotationId/accept')
  async acceptQuotation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quotationId') quotationId: string
  ) {
    return this.prisma.$transaction(async (tx) => {
      const quotation = await tx.quotation.findUnique({
        where: { id: quotationId },
        include: { inquiry: true },
      });
      if (!quotation) throw new NotFoundException('Quotation not found');
      if (quotation.inquiry.userId !== user.id) {
        throw new ForbiddenException('You can only accept your own quotations');
      }
      if (quotation.status !== 'SENT') {
        throw new ConflictException(
          `Quotation cannot be accepted in status ${quotation.status}`
        );
      }
      if (quotation.validUntil && quotation.validUntil < new Date()) {
        throw new ConflictException('Quotation has expired');
      }

      const claimed = await tx.quotation.updateMany({
        where: { id: quotationId, status: 'SENT' },
        data: { status: 'ACCEPTED' },
      });
      if (claimed.count !== 1) {
        throw new ConflictException('Quotation has already been processed');
      }

      await tx.inquiry.update({
        where: { id: quotation.inquiryId },
        data: { status: 'ACCEPTED' },
      });
      return tx.project.create({
        data: {
          customerId: user.id,
          title: quotation.inquiry.serviceTitle || 'Custom AMRIX Tech Project',
          summary: quotation.inquiry.summary,
          status: 'DISCOVERY',
          progress: 10,
        },
      });
    });
  }
}
