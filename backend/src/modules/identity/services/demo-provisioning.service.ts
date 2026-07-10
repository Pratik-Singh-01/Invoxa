import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../../database/prisma.service';
import { DemoFactory } from './demo-factory.service';
import { DemoSeedService } from './demo-seed.service';
import { randomUUID } from 'crypto';

@Injectable()
export class DemoProvisioningService {
  private readonly logger = new Logger(DemoProvisioningService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly factory: DemoFactory,
    private readonly seedService: DemoSeedService,
    private readonly jwtService: JwtService,
  ) {}

  async getExistingDemoSession(
    companyId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<any | null> {
    try {
      this.logger.log(`Checking for existing demo session for company ID: ${companyId}`);

      const company = await this.prisma.company.findFirst({
        where: {
          id: companyId,
          isDemo: true,
          expiresAt: {
            gt: new Date(),
          },
        },
        include: {
          users: {
            where: {
              deletedAt: null,
            },
            include: {
              roles: {
                include: {
                  role: true,
                },
              },
            },
          },
        },
      });

      if (!company || company.users.length === 0) {
        this.logger.log(`No active demo session or user found for company ID: ${companyId}`);
        return null;
      }

      const user = company.users[0];
      const primaryRole = user.roles[0]?.role?.name || 'OWNER';

      this.logger.log(`Reusing active demo workspace for company: ${company.businessName} (${company.id})`);

      // Generate tokens
      const { accessToken, refreshToken } = await this.generateTokens({
        sub: user.id,
        email: user.email,
        tenantId: user.tenantId,
        companyId: user.companyId,
        role: primaryRole,
      });

      // Save session in DB
      await this.prisma.session.create({
        data: {
          userId: user.id,
          tenantId: user.tenantId,
          token: accessToken,
          ipAddress,
          userAgent,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      // Save refresh token in DB
      await this.prisma.refreshToken.create({
        data: {
          userId: user.id,
          tenantId: user.tenantId,
          token: refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: primaryRole,
          tenantId: user.tenantId,
          tourCompleted: user.tourCompleted,
        },
        accessToken,
        refreshToken,
      };
    } catch (error: any) {
      this.logger.error(`Error reusing demo session: ${error.message}`, error.stack);
      return null;
    }
  }

  async provisionNewDemo(ipAddress?: string, userAgent?: string): Promise<any> {
    const suffix = this.factory.generateSuffix();
    const companyId = randomUUID();
    const userId = randomUUID();

    this.logger.log(`Provisioning new temporary demo company: Demo Company ${suffix} (${companyId})`);

    const passwordHash = await this.factory.hashPassword('Password123');

    // Create Company, Settings, Branding, User, and Role, and Seed everything inside a single transaction
    const { user, company } = await this.prisma.$transaction(
      async (tx) => {
        // 1. Create company
        const company = await tx.company.create({
          data: {
            id: companyId,
            tenantId: companyId,
            businessName: `Demo Company ${suffix}`,
            displayName: `Demo Company ${suffix}`,
            email: `demo-${suffix.toLowerCase()}@company.com`,
            phone: '+91 99999 88888',
            status: 'ACTIVE',
            isActive: true,
            isDemo: true,
            expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours
          },
        });

        // 2. Create branding
        await tx.branding.create({
          data: this.factory.getBranding(companyId),
        });

        // 3. Create settings
        await tx.companySettings.create({
          data: this.factory.getCompanySettings(companyId),
        });

        // 4. Create financial year
        await tx.financialYear.create({
          data: this.factory.getFinancialYear(companyId),
        });

        // 5. Create bank account
        await tx.bankAccount.create({
          data: this.factory.getBankAccount(companyId),
        });

        // 6. Create user
        const user = await tx.user.create({
          data: this.factory.getOwnerUser(companyId, suffix, passwordHash),
        });

        // 7. Create OWNER role for tenant
        const role = await tx.role.create({
          data: {
            tenantId: companyId,
            name: 'OWNER',
            description: 'Owner with full access permission control',
          },
        });

        // 8. Map user to OWNER role
        await tx.userRoleMap.create({
          data: {
            userId: user.id,
            roleId: role.id,
            tenantId: companyId,
          },
        });

        this.logger.log(`Standard tenant setup complete for demo company: ${companyId}. Invoking seed service...`);

        // 9. Call seed service
        await this.seedService.seedData(tx, companyId, user.id, suffix);

        return { user, company };
      },
      {
        timeout: 45000, // Seeding takes a few seconds, give it ample time
      }
    );

    this.logger.log(`Seeding complete. Registering active session for new demo user: ${user.email}`);

    // Generate JWTs
    const { accessToken, refreshToken } = await this.generateTokens({
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      companyId: user.companyId,
      role: 'OWNER',
    });

    // Create session in DB
    await this.prisma.session.create({
      data: {
        userId: user.id,
        tenantId: user.tenantId,
        token: accessToken,
        ipAddress,
        userAgent,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    // Save refresh token in DB
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tenantId: user.tenantId,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: 'OWNER',
        tenantId: user.tenantId,
        tourCompleted: user.tourCompleted,
      },
      accessToken,
      refreshToken,
    };
  }

  private async generateTokens(payload: {
    sub: string;
    email: string;
    tenantId: string;
    companyId: string;
    role: string;
  }) {
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '7d',
      secret: process.env.JWT_SECRET || 'invoxa-fallback-secret-key-2026',
    });

    const refreshToken = await this.jwtService.signAsync(
      { sub: payload.sub },
      {
        expiresIn: '7d',
        secret: process.env.JWT_REFRESH_SECRET || 'invoxa-fallback-refresh-secret-key-2026',
      },
    );

    return { accessToken, refreshToken };
  }
}
