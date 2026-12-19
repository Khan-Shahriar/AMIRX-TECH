import {
  BadRequestException,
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
import { IsString } from 'class-validator';
import { createHmac } from 'node:crypto';
import { PaginationQueryDto, resolvePagination } from '../../common/dto/pagination.dto';
import { loadEnv } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, RequirePermissions, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class ActivateLicenseDto {
  @IsString()
  licenseKey!: string;

  @IsString()
  deviceHash!: string;

  @IsString()
  deviceLabel!: string;
}

class CreateReleaseDto {
  @IsString()
  productId!: string;

  @IsString()
  version!: string;

  @IsString()
  platform!: string;

  @IsString()
  releaseNotes!: string;

  @IsString()
  storageKey!: string;
}

@ApiTags('Licensing & Downloads')
@Controller('licenses')
export class LicensingController {
  private readonly env = loadEnv();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  @Get('mine')
  listOwnLicenses(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query?: PaginationQueryDto
  ) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.license.findMany({
      where: { customerId: user.id },
      include: {
        product: { include: { releases: { where: { isRevoked: false } } } },
        activations: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  @Post('activate')
  async activateDevice(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ActivateLicenseDto
  ) {
    const license = await this.prisma.license.findUnique({
      where: { licenseKey: dto.licenseKey },
      include: { activations: true },
    });
    if (!license) throw new NotFoundException('License not found');
    if (license.customerId !== user.id) {
      throw new ForbiddenException('License does not belong to your account');
    }
    if (license.status !== 'ACTIVE') {
      throw new BadRequestException(`License is ${license.status.toLowerCase()}`);
    }
    if (license.expiresAt && license.expiresAt < new Date()) {
      throw new BadRequestException('License has expired');
    }

    const existing = license.activations.find(
      (a) => a.deviceHash === dto.deviceHash
    );
    if (existing) return existing;

    if (license.activations.length >= license.maxActivations) {
      throw new BadRequestException('Maximum device activation limit reached');
    }

    return this.prisma.licenseActivation.create({
      data: {
        licenseId: license.id,
        deviceHash: dto.deviceHash,
        deviceLabel: dto.deviceLabel,
      },
    });
  }

  /**
   * Issues a time-limited HMAC-signed download token after verifying ownership & entitlement.
   */
  @Get('downloads/:releaseId/url')
  async getSignedDownloadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('releaseId') releaseId: string
  ) {
    const release = await this.prisma.softwareRelease.findUnique({
      where: { id: releaseId },
    });
    if (!release || release.isRevoked) {
      throw new NotFoundException('Software release is unavailable');
    }

    const license = await this.prisma.license.findFirst({
      where: {
        customerId: user.id,
        productId: release.productId,
        status: 'ACTIVE',
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });
    if (!license) {
      throw new ForbiddenException('Active license required to download');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5 minutes
    const payload = `${release.id}:${user.id}:${expiresAt}`;
    const sig = createHmac('sha256', this.env.DOWNLOAD_SIGNING_SECRET)
      .update(payload)
      .digest('hex');

    return {
      releaseId: release.id,
      version: release.version,
      platform: release.platform,
      expiresAt,
      signedToken: `${expiresAt}.${sig}`,
    };
  }

  @Roles('administrator')
  @RequirePermissions('releases:manage')
  @Post('releases')
  async createRelease(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateReleaseDto
  ) {
    const release = await this.prisma.softwareRelease.create({ data: dto });
    await this.audit.log({
      actorId: actor.id,
      action: 'CREATE_RELEASE',
      targetType: 'SoftwareRelease',
      targetId: release.id,
    });
    return release;
  }

  @Roles('administrator')
  @RequirePermissions('releases:manage')
  @Patch('releases/:id/revoke')
  async revokeRelease(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string
  ) {
    const release = await this.prisma.softwareRelease.update({
      where: { id },
      data: { isRevoked: true },
    });
    await this.audit.log({
      actorId: actor.id,
      action: 'REVOKE_RELEASE',
      targetType: 'SoftwareRelease',
      targetId: id,
    });
    return release;
  }
}
