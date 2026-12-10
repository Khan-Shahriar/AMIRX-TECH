import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class UpdateSettingDto {
  @IsString()
  value!: string;
}

@ApiTags('Admin')
@Roles('administrator', 'super-administrator')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  @Get('overview')
  async getOverview() {
    const [users, inquiries, projects, orders, tickets] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.inquiry.count(),
      this.prisma.project.count(),
      this.prisma.order.count(),
      this.prisma.supportTicket.count(),
    ]);

    return { users, inquiries, projects, orders, tickets };
  }

  @Get('users')
  listUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        emailVerified: true,
        status: true,
        createdAt: true,
        profile: { select: { fullName: true, company: true } },
        roles: { include: { role: { select: { slug: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Roles('super-administrator')
  @Get('audit-logs')
  listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Roles('super-administrator')
  @Patch('settings/:key')
  async updateSetting(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('key') key: string,
    @Body() dto: UpdateSettingDto
  ) {
    const setting = await this.prisma.systemSetting.upsert({
      where: { key },
      update: { value: dto.value },
      create: { key, value: dto.value },
    });
    await this.audit.log({
      actorId: actor.id,
      action: 'UPDATE_SETTING',
      targetType: 'SystemSetting',
      targetId: key,
    });
    return setting;
  }
}
