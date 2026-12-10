import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { loadEnv } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../notifications/email.service';
import { AuditService } from '../rbac/audit.service';
import type { AuthenticatedUser, RoleSlug } from '../rbac/rbac.types';
import type {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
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
    private readonly audit: AuditService,
    private readonly emailService: EmailService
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
    const rawVerifyToken = generateRandomToken(24);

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

      await tx.verificationToken.create({
        data: {
          email,
          tokenHash: sha256(rawVerifyToken),
          purpose: 'EMAIL_VERIFY',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      return created;
    });

    await this.emailService.sendVerificationEmail(email, rawVerifyToken);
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

  private async issueSessionTokens(
    userId: string,
    meta: { ip?: string; userAgent?: string }
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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
    if (!user) throw new UnauthorizedException('Account not found');
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException('Account is suspended');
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

    const rawRefreshToken = generateRandomToken(32);
    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sha256(rawRefreshToken),
        ipAddress: meta.ip,
        userAgent: meta.userAgent,
        expiresAt: new Date(
          Date.now() + this.env.AUTH_TOKEN_TTL_SECONDS * 1000
        ),
      },
    });

    const accessToken = jwt.sign(
      {
        sub: authUser.id,
        email: authUser.email,
        fullName: authUser.fullName,
        roles: authUser.roles,
        permissions: authUser.permissions,
      },
      this.env.AUTH_JWT_SECRET,
      { expiresIn: this.env.AUTH_ACCESS_TTL_SECONDS }
    );

    return { user: authUser, accessToken, refreshToken: rawRefreshToken };
  }

  async login(dto: LoginDto, meta: { ip?: string; userAgent?: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.emailVerified) {
      throw new ForbiddenException(
        'Please verify your email address before signing in'
      );
    }

    const issued = await this.issueSessionTokens(user.id, meta);

    await this.audit.log({
      actorId: user.id,
      action: 'AUTH_LOGIN',
      targetType: 'User',
      targetId: user.id,
    });

    return issued;
  }

  /**
   * Rotates the refresh token: invalidates the presented session record
   * and issues a fresh short-lived access token + new refresh token.
   */
  async rotateRefreshToken(
    rawRefreshToken: string | undefined,
    meta: { ip?: string; userAgent?: string }
  ) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }

    const tokenHash = sha256(rawRefreshToken);
    const existing = await this.prisma.session.findUnique({
      where: { tokenHash },
    });

    if (!existing || existing.expiresAt < new Date()) {
      if (existing) {
        await this.prisma.session.delete({ where: { id: existing.id } });
      }
      throw new UnauthorizedException('Invalid or expired refresh session');
    }

    await this.prisma.session.delete({ where: { id: existing.id } });
    return this.issueSessionTokens(existing.userId, meta);
  }

  async logout(rawRefreshToken: string | undefined) {
    if (rawRefreshToken) {
      await this.prisma.session.deleteMany({
        where: { tokenHash: sha256(rawRefreshToken) },
      });
    }
    return { loggedOut: true };
  }

  async listSessions(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    await this.prisma.session.deleteMany({
      where: { id: sessionId, userId },
    });
    return { revoked: true };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.userProfile.upsert({
      where: { userId },
      update: dto,
      create: {
        userId,
        fullName: dto.fullName ?? 'AMRIX Customer',
        phone: dto.phone,
        company: dto.company,
        country: dto.country,
      },
    });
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
      await this.emailService.sendPasswordResetEmail(email, rawToken);
    }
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

  getGoogleAuthUrl(): string {
    if (!this.env.GOOGLE_CLIENT_ID) {
      throw new NotImplementedException(
        'Google OAuth is not configured (GOOGLE_CLIENT_ID missing)'
      );
    }
    const redirectUri = `${this.env.BACKEND_URL}/api/v1/auth/oauth/google/callback`;
    const params = new URLSearchParams({
      client_id: this.env.GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async handleGoogleCallback(
    code: string,
    meta: { ip?: string; userAgent?: string }
  ) {
    if (!this.env.GOOGLE_CLIENT_ID || !this.env.GOOGLE_CLIENT_SECRET) {
      throw new NotImplementedException('Google OAuth credentials not configured');
    }

    const redirectUri = `${this.env.BACKEND_URL}/api/v1/auth/oauth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.env.GOOGLE_CLIENT_ID,
        client_secret: this.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) {
      throw new UnauthorizedException('Google OAuth token exchange failed');
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new UnauthorizedException('Missing Google access token');
    }

    const profileRes = await fetch(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
    );
    if (!profileRes.ok) {
      throw new UnauthorizedException('Unable to load Google profile');
    }
    const profile = (await profileRes.json()) as {
      id: string;
      email: string;
      name?: string;
      picture?: string;
    };

    const user = await this.upsertOAuthUser({
      provider: 'GOOGLE',
      providerAccountId: profile.id,
      email: profile.email,
      fullName: profile.name ?? profile.email,
      avatarUrl: profile.picture,
    });

    return this.issueSessionTokens(user.id, meta);
  }

  getAppleAuthUrl(): string {
    if (!this.env.APPLE_CLIENT_ID) {
      throw new NotImplementedException(
        'Apple Sign In is not configured (APPLE_CLIENT_ID missing)'
      );
    }
    const redirectUri = `${this.env.BACKEND_URL}/api/v1/auth/oauth/apple/callback`;
    const params = new URLSearchParams({
      client_id: this.env.APPLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: 'code id_token',
      response_mode: 'form_post',
      scope: 'name email',
    });
    return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
  }

  async handleAppleCallback(
    idToken: string | undefined,
    meta: { ip?: string; userAgent?: string }
  ) {
    if (!this.env.APPLE_CLIENT_ID) {
      throw new NotImplementedException('Apple Sign In is not configured');
    }
    if (!idToken) {
      throw new UnauthorizedException('Missing Apple id_token');
    }
    const decoded = jwt.decode(idToken) as {
      sub?: string;
      email?: string;
      aud?: string;
    } | null;
    if (
      !decoded?.sub ||
      !decoded.email ||
      decoded.aud !== this.env.APPLE_CLIENT_ID
    ) {
      throw new UnauthorizedException('Invalid Apple identity token');
    }

    const user = await this.upsertOAuthUser({
      provider: 'APPLE',
      providerAccountId: decoded.sub,
      email: decoded.email,
      fullName: decoded.email.split('@')[0],
    });

    return this.issueSessionTokens(user.id, meta);
  }

  private async upsertOAuthUser(input: {
    provider: 'GOOGLE' | 'APPLE';
    providerAccountId: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
  }) {
    const email = input.email.trim().toLowerCase();
    const existingAccount = await this.prisma.authAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: input.provider,
          providerAccountId: input.providerAccountId,
        },
      },
      include: { user: true },
    });
    if (existingAccount) return existingAccount.user;

    const customerRole = await this.prisma.role.findUnique({
      where: { slug: 'customer' },
    });

    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      await this.prisma.authAccount.create({
        data: {
          userId: existingUser.id,
          provider: input.provider,
          providerAccountId: input.providerAccountId,
        },
      });
      return existingUser;
    }

    return this.prisma.user.create({
      data: {
        email,
        emailVerified: true,
        status: 'ACTIVE',
        profile: {
          create: {
            fullName: input.fullName,
            avatarUrl: input.avatarUrl,
          },
        },
        authAccounts: {
          create: {
            provider: input.provider,
            providerAccountId: input.providerAccountId,
          },
        },
        ...(customerRole
          ? { roles: { create: { roleId: customerRole.id } } }
          : {}),
      },
    });
  }
}
