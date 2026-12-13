import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsString } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class UpdateSettingDto {
  @IsString()
  value!: string;
}

class UpdateUserStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status!: 'ACTIVE' | 'SUSPENDED';
}

class UpdateUserRolesDto {
  @IsArray()
  @IsString({ each: true })
  roleSlugs!: string[];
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

  @Patch('users/:id/status')
  async updateUserStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') userId: string,
    @Body() dto: UpdateUserStatusDto
  ) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { status: dto.status },
      });
      if (dto.status === 'SUSPENDED') {
        await tx.session.deleteMany({ where: { userId } });
      }
      return user;
    });

    await this.audit.log({
      actorId: actor.id,
      action: `USER_STATUS_${dto.status}`,
      targetType: 'User',
      targetId: userId,
    });
    return { id: updated.id, status: updated.status };
  }

  @Roles('super-administrator')
  @Patch('users/:id/roles')
  async updateUserRoles(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') userId: string,
    @Body() dto: UpdateUserRolesDto
  ) {
    const roles = await this.prisma.role.findMany({
      where: { slug: { in: dto.roleSlugs } },
    });
    if (roles.length === 0) {
      throw new NotFoundException('No matching roles found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.createMany({
        data: roles.map((r) => ({ userId, roleId: r.id })),
      });
      // Revoke existing sessions so role changes take effect immediately
      await tx.session.deleteMany({ where: { userId } });
    });

    await this.audit.log({
      actorId: actor.id,
      action: 'USER_ROLES_UPDATED',
      targetType: 'User',
      targetId: userId,
      metadata: { roleSlugs: dto.roleSlugs },
    });

    return { userId, roles: roles.map((r) => r.slug) };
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
