import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import {
  type AuthenticatedUser,
  IS_PUBLIC_KEY,
  type PermissionKey,
  PERMISSIONS_KEY,
  ROLES_KEY,
  type RoleSlug,
} from './rbac.types';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const Roles = (...roles: RoleSlug[]) => SetMetadata(ROLES_KEY, roles);
export const RequirePermissions = (...permissions: PermissionKey[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    const req = ctx
      .switchToHttp()
      .getRequest<FastifyRequest & { user?: AuthenticatedUser }>();
    return req.user;
  }
);
