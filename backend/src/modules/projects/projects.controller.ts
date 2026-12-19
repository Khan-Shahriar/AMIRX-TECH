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
import { ProjectStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PaginationQueryDto, resolvePagination } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, RequirePermissions, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class UpdateProjectDto {
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;
}

class AddProjectUpdateDto {
  @IsString()
  title!: string;

  @IsString()
  message!: string;
}

@ApiTags('Projects')
@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  private isAdmin(user: AuthenticatedUser): boolean {
    return (
      user.roles.includes('administrator') ||
      user.roles.includes('super-administrator')
    );
  }

  private assertManagerOrAdmin(
    user: AuthenticatedUser,
    project: { managerId: string | null }
  ): void {
    if (this.isAdmin(user)) return;
    if (user.roles.includes('project-manager') && project.managerId === user.id) {
      return;
    }
    throw new ForbiddenException(
      'You are only permitted to access projects assigned to you'
    );
  }

  @RequirePermissions('projects:read:own')
  @Get('mine')
  listCustomerProjects(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.project.findMany({
      where: { customerId: user.id },
      include: { milestones: true, updates: true, documents: true },
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
    });
  }

  @Get(':id')
  async getProjectById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: { milestones: true, updates: true, documents: true },
    });
    if (!project) throw new NotFoundException('Project not found');

    if (this.isAdmin(user) || project.customerId === user.id) {
      return project;
    }
    if (user.roles.includes('project-manager') && project.managerId === user.id) {
      return project;
    }
    throw new ForbiddenException('Access denied');
  }

  @Roles('project-manager', 'administrator')
  @RequirePermissions('projects:manage:assigned')
  @Get()
  listManagedOrAllProjects(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.project.findMany({
      where: this.isAdmin(user) ? undefined : { managerId: user.id },
      include: { milestones: true },
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
    });
  }

  @Roles('project-manager', 'administrator')
  @RequirePermissions('projects:manage:assigned')
  @Patch(':id')
  async updateProject(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto
  ) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');
    this.assertManagerOrAdmin(actor, project);

    const updated = await this.prisma.project.update({
      where: { id },
      data: dto,
    });
    await this.audit.log({
      actorId: actor.id,
      action: 'PROJECT_UPDATE',
      targetType: 'Project',
      targetId: id,
    });
    return updated;
  }

  @Roles('project-manager', 'administrator')
  @RequirePermissions('projects:manage:assigned')
  @Post(':id/updates')
  async addUpdate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') projectId: string,
    @Body() dto: AddProjectUpdateDto
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!project) throw new NotFoundException('Project not found');
    this.assertManagerOrAdmin(actor, project);

    return this.prisma.projectUpdate.create({
      data: { projectId, title: dto.title, message: dto.message },
    });
  }
}
