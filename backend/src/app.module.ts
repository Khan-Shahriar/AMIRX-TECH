import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { AuthRbacGuard } from './modules/auth/auth.guard';
import { HealthController } from './modules/health/health.controller';
import { CmsController } from './modules/cms/cms.controller';
import { InquiriesController } from './modules/inquiries/inquiries.controller';
import { ProjectsController } from './modules/projects/projects.controller';
import { CommerceController } from './modules/commerce/commerce.controller';
import { LicensingController } from './modules/licensing/licensing.controller';
import { SupportController } from './modules/support/support.controller';
import { NotificationsController } from './modules/notifications/notifications.controller';
import { AdminController } from './modules/admin/admin.controller';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [
    HealthController,
    CmsController,
    InquiriesController,
    ProjectsController,
    CommerceController,
    LicensingController,
    SupportController,
    NotificationsController,
    AdminController,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AuthRbacGuard,
    },
  ],
})
export class AppModule {}
