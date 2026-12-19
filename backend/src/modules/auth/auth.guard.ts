import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import * as jwt from 'jsonwebtoken';
import { loadEnv } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import {
  type AuthenticatedUser,
  IS_PUBLIC_KEY,
  PERMISSIONS_KEY,
  ROLES_KEY,
  type RoleSlug,
} from '../rbac/rbac.types';

interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  roles: RoleSlug[];
  permissions: string[];
  sid?: string;
}

@Injectable()
export class AuthRbacGuard implements CanActivate {
  private readonly env = loadEnv();

  constructor(
    private readonly reflector: Reflector,
    @Optional() private readonly prisma?: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const req = context
      .switchToHttp()
      .getRequest<
        FastifyRequest & {
          user?: AuthenticatedUser;
          cookies?: Record<string, string | undefined>;
        }
      >();

    const token = this.extractToken(req);
    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          this.env.AUTH_JWT_SECRET
        ) as JwtPayload;

        // Hydrate live account status and roles from DB when available so
        // suspensions and role changes take effect immediately.
        // SKIP_DB_AUTH_CHECK is strictly ignored in production.
        const skipDbAuthCheck =
          this.env.NODE_ENV !== 'production' &&
          process.env.SKIP_DB_AUTH_CHECK === 'true';

        if (this.prisma && !skipDbAuthCheck) {
          if (this.env.NODE_ENV === 'production' && !decoded.sid) {
            if (!isPublic) {
              throw new UnauthorizedException('Invalid or expired session token');
            }
          } else {
            const dbUser = await this.prisma.user.findUnique({
              where: { id: decoded.sub },
              include: {
                profile: true,
                roles: {
                  include: {
                    role: {
                      include: { permissions: { include: { permission: true } } },
                    },
                  },
                },
                ...(decoded.sid
                  ? {
                      sessions: {
                        where: {
                          id: decoded.sid,
                          expiresAt: { gt: new Date() },
                        },
                        select: { id: true },
                        take: 1,
                      },
                    }
                  : {}),
              },
            });

            const sessionActive =
              !decoded.sid ||
              (Array.isArray(
                (dbUser as { sessions?: { id: string }[] } | null)?.sessions
              ) &&
                ((dbUser as { sessions?: { id: string }[] }).sessions?.length ??
                  0) > 0);

            if (
              !dbUser ||
              dbUser.status !== 'ACTIVE' ||
              !dbUser.emailVerified ||
              !sessionActive
            ) {
              if (!isPublic) {
                throw new UnauthorizedException(
                  !sessionActive
                    ? 'Session has been revoked or expired'
                    : 'Account is inactive or suspended'
                );
              }
            } else {
              req.user = {
                id: dbUser.id,
                email: dbUser.email,
                fullName: dbUser.profile?.fullName ?? dbUser.email,
                roles: dbUser.roles.map((r) => r.role.slug as RoleSlug),
                permissions: Array.from(
                  new Set(
                    dbUser.roles.flatMap((r) =>
                      r.role.permissions.map((p) => p.permission.key)
                    )
                  )
                ),
                ...(decoded.sid ? { sessionId: decoded.sid } : {}),
              };
            }
          }
        } else {
          req.user = {
            id: decoded.sub,
            email: decoded.email,
            fullName: decoded.fullName,
            roles: decoded.roles ?? [],
            permissions: decoded.permissions ?? [],
            ...(decoded.sid ? { sessionId: decoded.sid } : {}),
          };
        }
      } catch (err) {
        if (!isPublic) {
          if (err instanceof UnauthorizedException) throw err;
          throw new UnauthorizedException('Invalid or expired session token');
        }
      }
    }

    if (isPublic) {
      return true;
    }

    if (!req.user) {
      throw new UnauthorizedException('Authentication required');
    }

    const requiredRoles = this.reflector.getAllAndOverride<RoleSlug[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()]
    );
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole =
        req.user.roles.includes('super-administrator') ||
        requiredRoles.some((r) => req.user?.roles.includes(r));
      if (!hasRole) {
        throw new ForbiddenException('Insufficient role privileges');
      }
    }

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()]
    );
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPerm =
        req.user.roles.includes('super-administrator') ||
        requiredPermissions.every((p) => req.user?.permissions.includes(p));
      if (!hasPerm) {
        throw new ForbiddenException('Missing required permission');
      }
    }

    return true;
  }

  private extractToken(
    req: FastifyRequest & { cookies?: Record<string, string | undefined> }
  ): string | undefined {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    return req.cookies?.[this.env.AUTH_COOKIE_NAME];
  }
}
