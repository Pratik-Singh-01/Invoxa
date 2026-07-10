import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionGuard } from './guards/permission.guard';

import { DemoFactory } from './services/demo-factory.service';
import { DemoSeedService } from './services/demo-seed.service';
import { DemoProvisioningService } from './services/demo-provisioning.service';
import { DemoCleanupService } from './services/demo-cleanup.service';

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET || 'invoxa-fallback-secret-key-2026',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuthGuard,
    PermissionGuard,
    DemoFactory,
    DemoSeedService,
    DemoProvisioningService,
    DemoCleanupService,
  ],
  exports: [
    AuthService,
    JwtAuthGuard,
    PermissionGuard,
    JwtModule,
    DemoFactory,
    DemoSeedService,
    DemoProvisioningService,
    DemoCleanupService,
  ],
})
export class IdentityModule {}
