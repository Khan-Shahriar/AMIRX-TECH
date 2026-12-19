import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TicketPriority, TicketStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { PaginationQueryDto, resolvePagination } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { CurrentUser, RequirePermissions, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class CreateTicketDto {
  @IsString()
  @MinLength(3)
  subject!: string;

  @IsString()
  category!: string;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @IsString()
  @MinLength(5)
  message!: string;
}

class ReplyTicketDto {
  @IsString()
  @MinLength(1)
  body!: string;
}

class UpdateTicketStatusDto {
  @IsEnum(TicketStatus)
  status!: TicketStatus;
}

@ApiTags('Support')
@Controller('support/tickets')
export class SupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('mine')
  listOwnTickets(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.supportTicket.findMany({
      where: { customerId: user.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
    });
  }

  @Post()
  createTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTicketDto
  ) {
    return this.prisma.supportTicket.create({
      data: {
        customerId: user.id,
        subject: dto.subject.trim(),
        category: dto.category.trim(),
        priority: dto.priority ?? 'MEDIUM',
        messages: {
          create: { authorId: user.id, body: dto.message.trim() },
        },
      },
      include: { messages: true },
    });
  }

  @Post(':id/messages')
  async replyTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') ticketId: string,
    @Body() dto: ReplyTicketDto
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const isStaff =
      user.roles.includes('support-staff') ||
      user.roles.includes('administrator') ||
      user.roles.includes('super-administrator');

    if (!isStaff && ticket.customerId !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    return this.prisma.ticketMessage.create({
      data: { ticketId, authorId: user.id, body: dto.body.trim() },
    });
  }

  @Roles('support-staff', 'administrator')
  @RequirePermissions('support:manage:tickets')
  @Get()
  listAllTickets(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.supportTicket.findMany({
      include: { messages: true },
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
    });
  }

  @Roles('support-staff', 'administrator')
  @RequirePermissions('support:manage:tickets')
  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.prisma.supportTicket.update({
      where: { id },
      data: { status: dto.status },
    });
  }
}
