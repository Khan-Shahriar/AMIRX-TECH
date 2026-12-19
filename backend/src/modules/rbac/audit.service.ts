import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    actorId?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Prisma.InputJsonValue;
  }): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: params.actorId ?? null,
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId ?? null,
          metadata: params.metadata,
        },
      });
    } catch (err) {
      // Do not fail primary operations if audit logging encounters a transient DB error,
      // but emit a warning without exposing sensitive metadata payloads.
      const reason = err instanceof Error ? err.message : 'unknown error';
      this.logger.warn(
        `Audit log write failed for action=${params.action} targetType=${params.targetType}: ${reason}`
      );
    }
  }
}
