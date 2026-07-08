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

  async demoLogin(ipAddress?: string, userAgent?: string) {
    const demoEmail = 'demo@company.com';
    let user = await this.prisma.user.findUnique({
      where: { email: demoEmail },
      include: {
        roles: {
          include: { role: true },
        },
      },
    });

    const tenantId = '9afdcbe8-b8a1-47bc-b3a5-d9ce0d44c386';
    const userId = '30c5bee5-8a38-4ac1-badd-8662a81cce1c';

    if (!user) {
      const passwordHash = await argon2.hash('Password123');

      const companyExists = await this.prisma.company.findUnique({ where: { id: tenantId } });
      if (!companyExists) {
        await this.prisma.company.create({
          data: {
            id: tenantId,
            tenantId,
            businessName: 'Vercel India Enterprise',
            displayName: 'Vercel India',
            email: 'demo@company.com',
            phone: '+91 99999 88888',
            status: 'ACTIVE',
            isActive: true,
            branding: {
              create: {
                tenantId,
                primaryColor: '#000000',
                theme: 'LIGHT',
              }
            },
            settings: {
              create: {
                tenantId,
                isOnboarded: true,
              }
            }
          }
        });
      }

      const userExists = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          roles: {
            include: { role: true },
          },
        },
      });

      if (!userExists) {
        await this.prisma.user.create({
          data: {
            id: userId,
            tenantId,
            companyId: tenantId,
            email: demoEmail,
            passwordHash,
            fullName: 'Demo Reviewer',
            status: 'ACTIVE',
            isActive: true,
            tourCompleted: false,
          },
        });

        let role = await this.prisma.role.findFirst({
          where: { tenantId, name: UserRole.OWNER }
        });
        if (!role) {
          role = await this.prisma.role.create({
            data: {
              tenantId,
              name: UserRole.OWNER,
              description: 'Demo Owner Role'
            }
          });
        }

        await this.prisma.userRoleMap.create({
          data: {
            userId: userId,
            roleId: role.id,
            tenantId
          }
        });

        user = await this.prisma.user.findUnique({
          where: { id: userId },
          include: {
            roles: {
              include: { role: true },
            },
          },
        });
      } else {
        user = userExists;
      }
    }

    if (!user) {
      throw new UnauthorizedException('Demo user could not be created or retrieved');
    }

    const custCount = await this.prisma.customer.count({ where: { tenantId } });
    if (custCount < 50) {
      await this.seedLargeDemoDataset(tenantId, userId);
    }

    const primaryRole = user.roles[0]?.role?.name || UserRole.OWNER;

    const { accessToken, refreshToken } = await this.generateTokens({
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      companyId: user.companyId,
      role: primaryRole,
    });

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
  }

  private async seedLargeDemoDataset(tenantId: string, userId: string) {
    const customerList = [];
    const companies = ["Notion", "Linear", "Vercel", "Stripe", "Supabase", "Clerk", "Framer", "Arc", "Raycast", "Resend", "Dub", "Cal"];
    for (let i = 1; i <= 55; i++) {
      const cmpName = companies[i % companies.length];
      customerList.push({
        tenantId,
        customerCode: `CUS-DEMO-${String(i).padStart(3, '0')}`,
        customerType: i % 3 === 0 ? 'INDIVIDUAL' : 'COMPANY',
        businessName: `${cmpName} Labs Inc ${i}`,
        displayName: `${cmpName} Labs ${i}`,
        email: `billing-${i}@${cmpName.toLowerCase()}.com`,
        phone: `+919999900${String(i).padStart(3, '0')}`,
        status: 'ACTIVE',
        isActive: true,
        createdBy: userId,
      });
    }
    await this.prisma.customer.createMany({ data: customerList });
    const dbCustomers = await this.prisma.customer.findMany({ where: { tenantId } });

    const supplierList = [];
    const vendors = ["DHL Logistics", "AWS Cloud", "GCP Hosting", "GitHub Enterprise", "PostgreSQL Cloud", "Slack Corp", "Zoom Video"];
    for (let i = 1; i <= 25; i++) {
      const vendName = vendors[i % vendors.length];
      supplierList.push({
        tenantId,
        supplierCode: `SUP-DEMO-${String(i).padStart(3, '0')}`,
        supplierType: 'COMPANY',
        businessName: `${vendName} India Pvt Ltd ${i}`,
        displayName: `${vendName} ${i}`,
        email: `support-${i}@${vendName.toLowerCase().replace(' ', '')}.com`,
        phone: `+918888800${String(i).padStart(3, '0')}`,
        status: 'ACTIVE',
        isActive: true,
        createdBy: userId,
      });
    }
    await this.prisma.supplier.createMany({ data: supplierList });
    const dbSuppliers = await this.prisma.supplier.findMany({ where: { tenantId } });

    const productList = [];
    const prodNames = ["MacBook Pro 16", "Advanced Cloud Compute", "Custom VPN Router", "Enterprise Chat Bot", "Premium Database Cluster", "OAuth Gateway Client", "SaaS Dashboard Boilerplate"];
    for (let i = 1; i <= 105; i++) {
      const pName = prodNames[i % prodNames.length];
      productList.push({
        tenantId,
        sku: `PROD-DEMO-${String(i).padStart(3, '0')}`,
        name: `${pName} Edition ${i}`,
        description: `High performance premium business module version ${i}`,
        productType: i % 5 === 0 ? 'SERVICE' : 'GOODS',
        hsnCode: `HSN-${900 + i}`,
        status: 'ACTIVE',
        isActive: true,
        createdBy: userId,
      });
    }
    await this.prisma.product.createMany({ data: productList });
    const dbProducts = await this.prisma.product.findMany({ where: { tenantId } });

    const priceList = [];
    const stockList = [];
    for (const prod of dbProducts) {
      const randPrice = 500 + (Math.floor(Math.random() * 50) * 100);
      priceList.push({
        productId: prod.id,
        tenantId,
        priceType: 'RETAIL',
        amount: randPrice,
      });
      stockList.push({
        productId: prod.id,
        tenantId,
        quantity: prod.sku.includes('005') ? 2 : 25,
        minLevel: 10,
      });
    }
    await this.prisma.productPrice.createMany({ data: priceList });
    await this.prisma.stock.createMany({ data: stockList });

    const invoiceList: DemoInvoice[] = [];
    const invoiceItemList = [];
    const invoicePaymentList = [];
    let invoiceSeq = 1000;
    
    for (let i = 1; i <= 210; i++) {
      invoiceSeq++;
      const cust = dbCustomers[i % dbCustomers.length];
      const prod = dbProducts[i % dbProducts.length];
      const quantity = 1 + (i % 5);
      const price = 500 + (i * 20);
      const subTotal = price * quantity;
      const taxTotal = subTotal * 0.18;
      const grandTotal = subTotal + taxTotal;

      const date = new Date();
      date.setMonth(date.getMonth() - (i % 12));
      date.setDate(date.getDate() - (i % 28));

      const dueDate = new Date(date);
      dueDate.setDate(dueDate.getDate() + 15);

      const isUnpaid = i % 10 === 0;
      const paymentStatus = isUnpaid ? 'UNPAID' : 'PAID';
      const amountPaid = isUnpaid ? 0 : grandTotal;
      const amountDue = isUnpaid ? grandTotal : 0;

      invoiceList.push({
        id: `inv-id-demo-${i}`,
        tenantId,
        invoiceNumber: `INV-DEMO-${invoiceSeq}`,
        customerId: cust.id,
        date,
        dueDate,
        subTotal,
        taxTotal,
        grandTotal,
        amountPaid,
        amountDue,
        paymentStatus,
        status: 'COMPLETED',
        createdBy: userId,
      });

      invoiceItemList.push({
        invoiceId: `inv-id-demo-${i}`,
        productId: prod.id,
        tenantId,
        quantity,
        unitPrice: price,
        taxRate: 18.00,
        taxAmount: taxTotal,
        totalAmount: grandTotal,
      });

      if (!isUnpaid) {
        invoicePaymentList.push({
          invoiceId: `inv-id-demo-${i}`,
          tenantId,
          paymentDate: date,
          amount: grandTotal,
          paymentMode: 'BANK_TRANSFER',
          referenceNumber: `REF-DEMO-${invoiceSeq}`,
          createdBy: userId,
        });
      }
    }

    await this.prisma.invoice.createMany({ data: invoiceList.map(({ id, ...inv }) => inv) });
    const dbInvoices = await this.prisma.invoice.findMany({ where: { tenantId } });
    
    const finalItems = invoiceItemList.map((item, index) => ({
      ...item,
      invoiceId: dbInvoices[index]?.id || dbInvoices[0].id
    }));
    await this.prisma.invoiceItem.createMany({ data: finalItems });

    const finalPayments = invoicePaymentList.map((pay, index) => {
      const matchIdx = invoiceList.findIndex(inv => inv.id === pay.invoiceId);
      return {
        ...pay,
        invoiceId: dbInvoices[matchIdx]?.id || dbInvoices[0].id
      };
    });
    await this.prisma.invoicePayment.createMany({ data: finalPayments });

    const poList = [];
    const poItemList = [];
    let poSeq = 5000;
    for (let i = 1; i <= 35; i++) {
      poSeq++;
      const supp = dbSuppliers[i % dbSuppliers.length];
      const prod = dbProducts[i % dbProducts.length];
      const quantity = 10 + (i * 2);
      const unitPrice = 300 + (i * 10);
      const subTotal = unitPrice * quantity;
      const taxTotal = subTotal * 0.18;
      const grandTotal = subTotal + taxTotal;

      const date = new Date();
      date.setMonth(date.getMonth() - (i % 6));

      const deliveryDate = new Date(date);
      deliveryDate.setDate(deliveryDate.getDate() + 10);

      poList.push({
        id: `po-id-demo-${i}`,
        tenantId,
        poNumber: `PO-DEMO-${poSeq}`,
        supplierId: supp.id,
        date,
        deliveryDate,
        subTotal,
        taxTotal,
        grandTotal,
        status: i % 7 === 0 ? 'PENDING' : 'APPROVED',
        createdBy: userId,
      });

      poItemList.push({
        purchaseOrderId: `po-id-demo-${i}`,
        productId: prod.id,
        tenantId,
        quantity,
        unitPrice,
        taxRate: 18.00,
        taxAmount: taxTotal,
        totalAmount: grandTotal,
      });
    }

    await this.prisma.purchaseOrder.createMany({ data: poList.map(po => ({ ...po, id: undefined })) });
    const dbPos = await this.prisma.purchaseOrder.findMany({ where: { tenantId } });

    const finalPoItems = poItemList.map((item, index) => ({
      ...item,
      purchaseOrderId: dbPos[index]?.id || dbPos[0].id
    }));
    await this.prisma.purchaseOrderItem.createMany({ data: finalPoItems });

    const expenseList = [];
    const categories = ['RENT', 'SOFTWARE', 'UTILITIES', 'TRAVEL', 'MARKETING'];
    for (let i = 1; i <= 55; i++) {
      const cat = categories[i % categories.length];
      const amount = 2000 + (i * 150);
      const date = new Date();
      date.setMonth(date.getMonth() - (i % 12));

      expenseList.push({
        tenantId,
        description: `Showcase demo monthly expense for ${cat.toLowerCase()} - billing cycle ${i}`,
        amount,
        category: cat,
        date,
        createdBy: userId,
      });
    }
    await this.prisma.expense.createMany({ data: expenseList });

    await this.prisma.notification.createMany({
      data: [
        { tenantId, title: 'Overdue Invoice Alert', message: 'Invoice INV-DEMO-1002 is 14 days overdue.', isRead: false },
        { tenantId, title: 'Low Stock Alert', message: 'MacBook Pro 16 is below reorder level (2 left).', isRead: false },
        { tenantId, title: 'Purchase Approved', message: 'Purchase Order PO-DEMO-5004 has been approved.', isRead: false },
        { tenantId, title: 'New Customer Created', message: 'Notion Labs Inc 4 registered successfully.', isRead: false }
      ]
    });
  }
}
