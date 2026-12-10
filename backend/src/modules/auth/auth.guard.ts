import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import * as jwt from 'jsonwebtoken';
import { loadEnv } from '../../config/env';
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
}

@Injectable()
export class AuthRbacGuard implements CanActivate {
  private readonly env = loadEnv();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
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
        req.user = {
          id: decoded.sub,
          email: decoded.email,
          fullName: decoded.fullName,
          roles: decoded.roles ?? [],
          permissions: decoded.permissions ?? [],
        };
      } catch {
        if (!isPublic) {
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
