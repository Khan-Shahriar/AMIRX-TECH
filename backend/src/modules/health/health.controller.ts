import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { PrismaService } from '../../prisma/prisma.service';
import { Public } from '../rbac/rbac.decorators';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  getHealth() {
    return {
      status: 'ok',
      service: 'amrix-tech-backend',
    };
  }

  @Get('ready')
  async getReadiness(@Res({ passthrough: true }) reply: FastifyReply) {
    let database = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'unavailable';
      void reply.status(HttpStatus.SERVICE_UNAVAILABLE);
    }

    return {
      status: database === 'connected' ? 'ready' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
