import { Injectable, UnauthorizedException, ConflictException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { RegisterDto, LoginDto, ChangePasswordDto, UpdateProfileDto } from './dto/auth.dto';
import * as argon2 from 'argon2';
import { UserRole } from './types/shared';

interface DemoInvoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  customerId: string;
  date: Date;
  dueDate: Date;
  subTotal: number;
  taxTotal: number;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
  paymentStatus: string;
  status: string;
  createdBy: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('User email is already registered');
    }

    // Check if GSTIN exists (if provided)
    if (dto.gstin) {
      const existingCompany = await this.prisma.company.findUnique({
        where: { gstin: dto.gstin },
      });
      if (existingCompany) {
        throw new ConflictException('Company with this GSTIN already exists');
      }
    }

    // Crypt password using Argon2
    const passwordHash = await argon2.hash(dto.password);

    // Transaction to create Company, Tenant, Owner role, and User
    return this.prisma.$transaction(async (tx) => {
      // 1. Create Company
      const company = await tx.company.create({
        data: {
          tenantId: '00000000-0000-0000-0000-000000000000', // Temporary tenantId
          businessName: dto.businessName,
          displayName: dto.displayName,
          gstin: dto.gstin,
          pan: dto.pan,
          email: dto.email,
          phone: dto.phone,
          status: 'ACTIVE',
        },
      });

      // Update company's tenantId to match its own ID (Multi-tenant partition)
      const updatedCompany = await tx.company.update({
        where: { id: company.id },
        data: { tenantId: company.id },
      });

      // 1.5 Initialize default Branding and CompanySettings
      await tx.branding.create({
        data: {
          companyId: updatedCompany.id,
          tenantId: updatedCompany.id,
          primaryColor: '#0f172a',
          theme: 'LIGHT',
        },
      });

      await tx.companySettings.create({
        data: {
          companyId: updatedCompany.id,
          tenantId: updatedCompany.id,
          isOnboarded: false,
        },
      });

      // 2. Create User
      const user = await tx.user.create({
        data: {
          tenantId: updatedCompany.id,
          companyId: updatedCompany.id,
          email: dto.email,
          fullName: dto.fullName,
          passwordHash,
          status: 'ACTIVE',
        },
      });

      // 3. Create default Owner Role
      const role = await tx.role.create({
        data: {
          tenantId: updatedCompany.id,
          name: UserRole.OWNER,
          description: 'Owner with full access permission control',
        },
      });

      // 4. Assign Owner Role to the User
      await tx.userRoleMap.create({
        data: {
          userId: user.id,
          roleId: role.id,
          tenantId: updatedCompany.id,
        },
      });

      // Return clean user object
      return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        company: {
          id: updatedCompany.id,
          businessName: updatedCompany.businessName,
        },
      };
    });
  }

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        roles: {
          include: { role: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password credentials');
    }

    // Verify password hash
    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password credentials');
    }

    const primaryRole = user.roles[0]?.role?.name || UserRole.VIEWER;

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens({
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      companyId: user.companyId,
      role: primaryRole,
    });

    // Create session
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

    // Save refresh token
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tenantId: user.tenantId,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: primaryRole,
        tenantId: user.tenantId,
      },
    };
  }

  async logout(accessToken: string) {
    // Revoke Session
    await this.prisma.session.deleteMany({
      where: { token: accessToken },
    });
  }

  async refresh(refreshTokenStr: string) {
    const token = await this.prisma.refreshToken.findUnique({
      where: { token: refreshTokenStr },
    });

    if (!token || token.isRevoked || token.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: token.userId },
      include: {
        roles: {
          include: { role: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    const primaryRole = user.roles[0]?.role?.name || UserRole.VIEWER;

    // Issue new tokens
    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      companyId: user.companyId,
      role: primaryRole,
    });

    // Revoke old refresh token
    await this.prisma.refreshToken.update({
      where: { id: token.id },
      data: { isRevoked: true },
    });

    // Save new refresh token
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tenantId: user.tenantId,
        token: tokens.refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return tokens;
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        tenantId: true,
        companyId: true,
        status: true,
        company: {
          select: {
            businessName: true,
            gstin: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User profile not found');
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { fullName: dto.fullName },
      select: { id: true, fullName: true, email: true },
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await argon2.hash(dto.newPassword);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }

  async getSessions(userId: string) {
    return this.prisma.session.findMany({
      where: { userId },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) {
      throw new NotFoundException('Session not found or unauthorized');
    }

    await this.prisma.session.delete({
      where: { id: sessionId },
    });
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

  async listUsers(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId, deletedAt: null },
      include: {
        roles: {
          include: { role: true }
        }
      }
    });
  }

  async createUser(tenantId: string, companyId: string, dto: any) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email }
    });
    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await argon2.hash(dto.password);
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          tenantId,
          companyId,
          email: dto.email,
          fullName: dto.fullName,
          passwordHash,
          status: 'ACTIVE'
        }
      });

      let role = await tx.role.findFirst({
        where: { tenantId, name: dto.role }
      });
      if (!role) {
        role = await tx.role.create({
          data: {
            tenantId,
            name: dto.role,
            description: `${dto.role} role`
          }
        });
      }

      await tx.userRoleMap.create({
        data: {
          userId: user.id,
          roleId: role.id,
          tenantId
        }
      });

      return user;
    });
  }

  async updateUser(tenantId: string, userId: string, dto: any) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId, deletedAt: null }
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: any = {};
    if (dto.fullName) updateData.fullName = dto.fullName;
    if (dto.email) updateData.email = dto.email;
    if (dto.password) updateData.passwordHash = await argon2.hash(dto.password);
    if (dto.status) updateData.status = dto.status;

    return this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: updateData
      });

      if (dto.role) {
        await tx.userRoleMap.deleteMany({
          where: { userId }
        });

        let role = await tx.role.findFirst({
          where: { tenantId, name: dto.role }
        });
        if (!role) {
          role = await tx.role.create({
            data: {
              tenantId,
              name: dto.role,
              description: `${dto.role} role`
            }
          });
        }

        await tx.userRoleMap.create({
          data: {
            userId,
            roleId: role.id,
            tenantId
          }
        });
      }

      return updatedUser;
    });
  }

  async deleteUser(tenantId: string, userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId, deletedAt: null }
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() }
    });
  }

  async setTourCompleted(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { tourCompleted: true }
    });
  }
}
