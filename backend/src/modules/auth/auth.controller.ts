import {
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { loadEnv } from '../../config/env';
import { CurrentUser, Public, RequirePermissions } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
  VerifyEmailDto,
} from './auth.dto';
import { AuthService } from './auth.service';

const OAUTH_STATE_COOKIE = 'amrix_oauth_state';

export const AUTH_RATE_LIMIT_MAX_BUCKETS = 10_000;
const OVERFLOW_BUCKET_KEY = '__overflow__';

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();
  private readonly maxRequests = 12;
  private readonly windowMs = 60_000;
  private readonly maxBuckets: number;

  constructor(@Optional() maxBuckets = AUTH_RATE_LIMIT_MAX_BUCKETS) {
    this.maxBuckets = Math.max(2, maxBuckets);
  }

  getBucketCount(): number {
    return this.buckets.size;
  }

  private normalizePath(
    req: FastifyRequest & { routeOptions?: { url?: string } }
  ): string {
    if (req.routeOptions?.url) {
      return req.routeOptions.url;
    }
    const rawUrl = req.url ?? '/';
    const qIdx = rawUrl.indexOf('?');
    return qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
  }

  private pruneExpired(now: number): void {
    for (const [k, v] of this.buckets) {
      if (v.resetAt <= now) {
        this.buckets.delete(k);
      }
    }
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context
      .switchToHttp()
      .getRequest<FastifyRequest & { routeOptions?: { url?: string } }>();
    const normalizedPath = this.normalizePath(req);
    const rawKey = `${req.ip ?? 'unknown'}:${normalizedPath}`;
    const now = Date.now();

    let key = rawKey;
    let entry = this.buckets.get(key);

    if (entry && entry.resetAt <= now) {
      this.buckets.delete(key);
      entry = undefined;
    }

    if (!entry) {
      if (this.buckets.size >= this.maxBuckets - 1) {
        this.pruneExpired(now);
      }
      if (this.buckets.size >= this.maxBuckets - 1) {
        // Capacity exhausted with active non-expired buckets: route overflow
        // into a shared bounded bucket so active buckets are never evicted
        // and rate limiting is never silently disabled.
        key = OVERFLOW_BUCKET_KEY;
        entry = this.buckets.get(key);
        if (entry && entry.resetAt <= now) {
          this.buckets.delete(key);
          entry = undefined;
        }
      }
    }

    if (!entry) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    if (entry.count >= this.maxRequests) {
      throw new HttpException(
        'Too many authentication requests. Please try again shortly.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    entry.count += 1;
    return true;
  }
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  private readonly env = loadEnv();

  constructor(private readonly auth: AuthService) {}

  private setAuthCookies(
    reply: FastifyReply,
    accessToken: string,
    refreshToken: string
  ) {
    const isProd = this.env.NODE_ENV === 'production';
    void reply.setCookie(this.env.AUTH_COOKIE_NAME, accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: this.env.AUTH_ACCESS_TTL_SECONDS,
    });
    void reply.setCookie(this.env.AUTH_REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/api/v1/auth',
      maxAge: this.env.AUTH_TOKEN_TTL_SECONDS,
    });
  }

  private setOAuthCookie(
    reply: FastifyReply,
    payload: { state: string; nonce?: string },
    crossSitePost = false
  ) {
    const isProd = this.env.NODE_ENV === 'production';
    void reply.setCookie(OAUTH_STATE_COOKIE, JSON.stringify(payload), {
      httpOnly: true,
      // Apple Sign In uses cross-site response_mode=form_post, which requires
      // SameSite=None; Secure in production browsers.
      sameSite: crossSitePost && isProd ? 'none' : 'lax',
      secure: isProd || (crossSitePost && isProd),
      path: '/api/v1/auth/oauth',
      maxAge: 300,
    });
  }

  private readOAuthCookie(
    req: FastifyRequest & { cookies?: Record<string, string | undefined> }
  ): { state?: string; nonce?: string } {
    const raw = req.cookies?.[OAUTH_STATE_COOKIE];
    if (!raw) return {};
    try {
      return JSON.parse(raw) as { state?: string; nonce?: string };
    } catch {
      return {};
    }
  }

  @Public()
  @UseGuards(AuthRateLimitGuard)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @UseGuards(AuthRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply
  ) {
    const result = await this.auth.login(dto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    this.setAuthCookies(reply, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Public()
  @UseGuards(AuthRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(
    @Req() req: FastifyRequest & { cookies?: Record<string, string | undefined> },
    @Res({ passthrough: true }) reply: FastifyReply
  ) {
    const rawRefresh = req.cookies?.[this.env.AUTH_REFRESH_COOKIE_NAME];
    const result = await this.auth.rotateRefreshToken(rawRefresh, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    this.setAuthCookies(reply, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @HttpCode(HttpStatus.OK)
  @Post('logout')
  async logout(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Req() req: FastifyRequest & { cookies?: Record<string, string | undefined> },
    @Res({ passthrough: true }) reply: FastifyReply
  ) {
    const rawRefresh = req.cookies?.[this.env.AUTH_REFRESH_COOKIE_NAME];
    await this.auth.logout(rawRefresh, user?.sessionId);
    void reply.clearCookie(this.env.AUTH_COOKIE_NAME, { path: '/' });
    void reply.clearCookie(this.env.AUTH_REFRESH_COOKIE_NAME, {
      path: '/api/v1/auth',
    });
    return { loggedOut: true };
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }

  @RequirePermissions('profile:manage:own')
  @Patch('profile')
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto
  ) {
    return this.auth.updateProfile(user.id, dto);
  }

  @RequirePermissions('profile:manage:own')
  @Get('sessions')
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.listSessions(user.id);
  }

  @RequirePermissions('profile:manage:own')
  @Delete('sessions/:id')
  revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') sessionId: string
  ) {
    return this.auth.revokeSession(user.id, sessionId);
  }

  @Public()
  @UseGuards(AuthRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.auth.verifyEmail(dto);
  }

  @Public()
  @UseGuards(AuthRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.requestPasswordReset(dto);
  }

  @Public()
  @UseGuards(AuthRateLimitGuard)
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Public()
  @Get('providers')
  getOAuthProviders() {
    return {
      email: true,
      google: Boolean(this.env.GOOGLE_CLIENT_ID),
      apple: Boolean(this.env.APPLE_CLIENT_ID),
    };
  }

  @Public()
  @Get('oauth/google')
  googleRedirect(@Res() reply: FastifyReply) {
    const { state } = this.auth.createOAuthStatePair();
    this.setOAuthCookie(reply, { state });
    return reply.redirect(this.auth.getGoogleAuthUrl(state));
  }

  @Public()
  @Get('oauth/google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Req() req: FastifyRequest & { cookies?: Record<string, string | undefined> },
    @Res() reply: FastifyReply
  ) {
    const saved = this.readOAuthCookie(req);
    void reply.clearCookie(OAUTH_STATE_COOKIE, { path: '/api/v1/auth/oauth' });
    const result = await this.auth.handleGoogleCallback(
      code,
      state,
      saved.state,
      { ip: req.ip, userAgent: req.headers['user-agent'] }
    );
    this.setAuthCookies(reply, result.accessToken, result.refreshToken);
    return reply.redirect(`${this.env.FRONTEND_URL}/portal`, 302);
  }

  @Public()
  @Get('oauth/apple')
  appleRedirect(@Res() reply: FastifyReply) {
    const { state, nonce } = this.auth.createOAuthStatePair();
    this.setOAuthCookie(reply, { state, nonce }, true);
    return reply.redirect(this.auth.getAppleAuthUrl(state, nonce));
  }

  @Public()
  @Post('oauth/apple/callback')
  async appleCallback(
    @Body('id_token') idToken: string | undefined,
    @Body('state') state: string | undefined,
    @Req() req: FastifyRequest & { cookies?: Record<string, string | undefined> },
    @Res() reply: FastifyReply
  ) {
    const saved = this.readOAuthCookie(req);
    const isProd = this.env.NODE_ENV === 'production';
    void reply.clearCookie(OAUTH_STATE_COOKIE, {
      path: '/api/v1/auth/oauth',
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
    });
    const result = await this.auth.handleAppleCallback(
      idToken,
      state,
      saved.state,
      saved.nonce,
      { ip: req.ip, userAgent: req.headers['user-agent'] }
    );
    this.setAuthCookies(reply, result.accessToken, result.refreshToken);
    return reply.redirect(`${this.env.FRONTEND_URL}/portal`, 302);
  }
}
