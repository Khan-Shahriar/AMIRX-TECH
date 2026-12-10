import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class UpdateProjectDto {
  @IsOptional()
  @IsString()
  status?: 'DISCOVERY' | 'PLANNING' | 'IN_PROGRESS' | 'TESTING' | 'LAUNCHED' | 'ON_HOLD';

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

  @Get('mine')
  listCustomerProjects(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.project.findMany({
      where: { customerId: user.id },
      include: { milestones: true, updates: true, documents: true },
      orderBy: { updatedAt: 'desc' },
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

    const isStaff =
      user.roles.includes('administrator') ||
      user.roles.includes('super-administrator') ||
      user.roles.includes('project-manager');
    if (!isStaff && project.customerId !== user.id) {
      throw new ForbiddenException('Access denied');
    }
    return project;
  }

  @Roles('project-manager', 'administrator')
  @Get()
  listAllProjects() {
    return this.prisma.project.findMany({
      include: { milestones: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  @Roles('project-manager', 'administrator')
  @Patch(':id')
  async updateProject(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto
  ) {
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
  @Post(':id/updates')
  addUpdate(@Param('id') projectId: string, @Body() dto: AddProjectUpdateDto) {
    return this.prisma.projectUpdate.create({
      data: { projectId, title: dto.title, message: dto.message },
    });
  }
}
