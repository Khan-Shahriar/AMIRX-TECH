import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { loadEnv } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import type { AuthenticatedUser, RoleSlug } from '../rbac/rbac.types';
import type {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './auth.dto';
import {
  generateRandomToken,
  hashPassword,
  sha256,
  verifyPassword,
} from './password.util';

@Injectable()
export class AuthService {
  private readonly env = loadEnv();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await hashPassword(dto.password);
    const customerRole = await this.prisma.role.findUnique({
      where: { slug: 'customer' },
    });

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          status: 'PENDING_VERIFICATION',
          profile: { create: { fullName: dto.fullName.trim() } },
          authAccounts: {
            create: { provider: 'EMAIL', providerAccountId: email },
          },
          ...(customerRole
            ? { roles: { create: { roleId: customerRole.id } } }
            : {}),
        },
        include: { profile: true },
      });

      const rawToken = generateRandomToken(24);
      await tx.verificationToken.create({
        data: {
          email,
          tokenHash: sha256(rawToken),
          purpose: 'EMAIL_VERIFY',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      return created;
    });

    await this.audit.log({
      actorId: user.id,
      action: 'AUTH_REGISTER',
      targetType: 'User',
      targetId: user.id,
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.profile?.fullName ?? dto.fullName.trim(),
      emailVerified: user.emailVerified,
    };
  }

  async login(dto: LoginDto, meta: { ip?: string; userAgent?: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
        roles: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedException('Account is suspended');
    }

    const roles = user.roles.map((r) => r.role.slug as RoleSlug);
    const permissions = Array.from(
      new Set(
        user.roles.flatMap((r) =>
          r.role.permissions.map((p) => p.permission.key)
        )
      )
    );

    const authUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.profile?.fullName ?? user.email,
      roles,
      permissions,
    };

    const sessionToken = generateRandomToken(32);
    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sha256(sessionToken),
        ipAddress: meta.ip,
        userAgent: meta.userAgent,
        expiresAt: new Date(
          Date.now() + this.env.AUTH_TOKEN_TTL_SECONDS * 1000
        ),
      },
    });

    const jwtToken = jwt.sign(
      {
        sub: authUser.id,
        email: authUser.email,
        fullName: authUser.fullName,
        roles: authUser.roles,
        permissions: authUser.permissions,
      },
      this.env.AUTH_JWT_SECRET,
      { expiresIn: this.env.AUTH_TOKEN_TTL_SECONDS }
    );

    await this.audit.log({
      actorId: user.id,
      action: 'AUTH_LOGIN',
      targetType: 'User',
      targetId: user.id,
    });

    return { user: authUser, accessToken: jwtToken };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const tokenHash = sha256(dto.token);
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.purpose !== 'EMAIL_VERIFY' ||
      record.usedAt ||
      record.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    await this.prisma.$transaction([
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { email: record.email },
        data: { emailVerified: true, status: 'ACTIVE' },
      }),
    ]);

    return { verified: true };
  }

  async requestPasswordReset(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) {
      const rawToken = generateRandomToken(24);
      await this.prisma.verificationToken.create({
        data: {
          email,
          tokenHash: sha256(rawToken),
          purpose: 'PASSWORD_RESET',
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
    }
    // Always return identical response to prevent account enumeration
    return {
      accepted: true,
      message: 'If an account exists for that email, a reset link has been queued.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = sha256(dto.token);
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.purpose !== 'PASSWORD_RESET' ||
      record.usedAt ||
      record.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await hashPassword(dto.newPassword);
    await this.prisma.$transaction([
      this.prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { email: record.email },
        data: { passwordHash },
      }),
    ]);

    return { reset: true };
  }
}
