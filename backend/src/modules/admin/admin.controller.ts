import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsArray, IsIn, IsString } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, RequirePermissions, Roles } from '../rbac/rbac.decorators';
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

  @RequirePermissions('users:manage')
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

  @RequirePermissions('users:manage')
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

  @RequirePermissions('users:manage')
  @Patch('users/:id/status')
  async updateUserStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') userId: string,
    @Body() dto: UpdateUserStatusDto
  ) {
    if (userId === actor.id && dto.status === 'SUSPENDED') {
      throw new BadRequestException('You cannot suspend your own account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: { select: { slug: true } } } } },
    });
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const targetIsSuperAdmin = target.roles.some(
      (r) => r.role.slug === 'super-administrator'
    );
    if (
      targetIsSuperAdmin &&
      !actor.roles.includes('super-administrator')
    ) {
      throw new ForbiddenException(
        'Only a super-administrator can modify a super-administrator account'
      );
    }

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
  @RequirePermissions('roles:manage')
  @Patch('users/:id/roles')
  async updateUserRoles(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') userId: string,
    @Body() dto: UpdateUserRolesDto
  ) {
    const uniqueSlugs = Array.from(
      new Set(dto.roleSlugs.map((s) => s.trim()).filter(Boolean))
    );
    if (uniqueSlugs.length === 0) {
      throw new BadRequestException('At least one role slug is required');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: { select: { slug: true } } } } },
    });
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const roles = await this.prisma.role.findMany({
      where: { slug: { in: uniqueSlugs } },
    });
    if (roles.length !== uniqueSlugs.length) {
      throw new BadRequestException('One or more requested roles do not exist');
    }

    const currentlySuperAdmin = target.roles.some(
      (r) => r.role.slug === 'super-administrator'
    );
    const willBeSuperAdmin = uniqueSlugs.includes('super-administrator');
    if (currentlySuperAdmin && !willBeSuperAdmin) {
      const otherActiveSuperAdmins = await this.prisma.userRole.count({
        where: {
          userId: { not: userId },
          role: { slug: 'super-administrator' },
          user: { status: 'ACTIVE', emailVerified: true },
        },
      });
      if (otherActiveSuperAdmins === 0) {
        throw new BadRequestException(
          'Cannot remove the last active super-administrator'
        );
      }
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
      metadata: { roleSlugs: uniqueSlugs },
    });

    return { userId, roles: roles.map((r) => r.slug) };
  }

  @Roles('super-administrator')
  @RequirePermissions('settings:manage')
  @Get('audit-logs')
  listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Roles('super-administrator')
  @RequirePermissions('settings:manage')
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
