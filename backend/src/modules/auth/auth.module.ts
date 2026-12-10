import { Module } from '@nestjs/common';
import { EmailService } from '../notifications/email.service';
import { AuditService } from '../rbac/audit.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, AuditService, EmailService],
  exports: [AuthService, AuditService, EmailService],
})
export class AuthModule {}
