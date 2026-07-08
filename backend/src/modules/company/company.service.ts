import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { 
  UpdateCompanyDto, 
  CreateBankAccountDto, 
  UpdateBankAccountDto, 
  UpdateSettingsDto, 
  UpdateBrandingDto, 
  CreateFinancialYearDto 
} from './dto/company.dto';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  async getCompany(tenantId: string) {
    const company = await this.prisma.company.findFirst({
      where: { id: tenantId, deletedAt: null },
      include: {
        branding: true,
        settings: true,
        bankAccounts: { where: { deletedAt: null } },
        financialYears: true,
      },
    });

    if (!company) {
      throw new NotFoundException('Company profile not found');
    }

    // Proactively initialize default Branding and Settings if missing
    if (!company.branding) {
      await this.prisma.branding.create({
        data: {
          companyId: company.id,
          tenantId: company.tenantId,
          primaryColor: '#0f172a',
          theme: 'LIGHT',
        },
      });
    }

    if (!company.settings) {
      await this.prisma.companySettings.create({
        data: {
          companyId: company.id,
          tenantId: company.tenantId,
          isOnboarded: false,
        },
      });
    }

    // Refetch if initialized
    if (!company.branding || !company.settings) {
      return this.prisma.company.findFirst({
        where: { id: tenantId, deletedAt: null },
        include: {
          branding: true,
          settings: true,
          bankAccounts: { where: { deletedAt: null } },
          financialYears: true,
        },
      });
    }

    return company;
  }

  async updateCompany(tenantId: string, dto: UpdateCompanyDto) {
    return this.prisma.company.update({
      where: { id: tenantId },
      data: dto,
    });
  }

  async updateBranding(tenantId: string, dto: UpdateBrandingDto) {
    return this.prisma.branding.upsert({
      where: { companyId: tenantId },
      update: dto,
      create: {
        companyId: tenantId,
        tenantId,
        primaryColor: dto.primaryColor || '#0f172a',
        secondaryColor: dto.secondaryColor || '#64748b',
        companyMotto: dto.companyMotto,
        logoUrl: dto.logoUrl,
        stampUrl: dto.stampUrl,
        faviconUrl: dto.faviconUrl,
        theme: dto.theme || 'LIGHT',
      },
    });
  }

  async saveLogoPath(tenantId: string, filePath: string) {
    await this.prisma.branding.upsert({
      where: { companyId: tenantId },
      update: { logoUrl: filePath },
      create: {
        companyId: tenantId,
        tenantId,
        logoUrl: filePath,
      },
    });
    return { logoUrl: filePath };
  }

  async saveStampPath(tenantId: string, filePath: string) {
    await this.prisma.branding.upsert({
      where: { companyId: tenantId },
      update: { stampUrl: filePath },
      create: {
        companyId: tenantId,
        tenantId,
        stampUrl: filePath,
      },
    });
    return { stampUrl: filePath };
  }

  async getBankAccounts(tenantId: string) {
    return this.prisma.bankAccount.findMany({
      where: { companyId: tenantId, deletedAt: null },
    });
  }

  async addBankAccount(tenantId: string, dto: CreateBankAccountDto) {
    if (dto.isDefault) {
      // Unset any existing default account
      await this.prisma.bankAccount.updateMany({
        where: { companyId: tenantId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return this.prisma.bankAccount.create({
      data: {
        companyId: tenantId,
        tenantId,
        bankName: dto.bankName,
        accountName: dto.accountName,
        accountNumber: dto.accountNumber,
        ifscCode: dto.ifscCode,
        branchName: dto.branchName,
        isDefault: dto.isDefault || false,
      },
    });
  }

  async updateBankAccount(tenantId: string, id: string, dto: UpdateBankAccountDto) {
    const account = await this.prisma.bankAccount.findFirst({
      where: { id, companyId: tenantId, deletedAt: null },
    });
    if (!account) {
      throw new NotFoundException('Bank account not found');
    }

    if (dto.isDefault) {
      await this.prisma.bankAccount.updateMany({
        where: { companyId: tenantId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return this.prisma.bankAccount.update({
      where: { id },
      data: dto,
    });
  }

  async deleteBankAccount(tenantId: string, id: string) {
    const account = await this.prisma.bankAccount.findFirst({
      where: { id, companyId: tenantId, deletedAt: null },
    });
    if (!account) {
      throw new NotFoundException('Bank account not found');
    }

    return this.prisma.bankAccount.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async getSettings(tenantId: string) {
    const settings = await this.prisma.companySettings.findUnique({
      where: { companyId: tenantId },
    });
    if (!settings) {
      return this.prisma.companySettings.create({
        data: { companyId: tenantId, tenantId, isOnboarded: false },
      });
    }
    return settings;
  }

  async updateSettings(tenantId: string, dto: UpdateSettingsDto) {
    return this.prisma.companySettings.upsert({
      where: { companyId: tenantId },
      update: dto,
      create: {
        companyId: tenantId,
        tenantId,
        isOnboarded: dto.isOnboarded || false,
        currency: dto.currency || 'INR',
        invoicePrefix: dto.invoicePrefix || 'INV',
        purchaseOrderPrefix: dto.purchaseOrderPrefix || 'PO',
        quotationPrefix: dto.quotationPrefix || 'QT',
        startingNumber: dto.startingNumber || 1,
        footer: dto.footer,
        termsAndConditions: dto.termsAndConditions,
        taxPercentage: dto.taxPercentage || 18.0,
        showLogo: dto.showLogo ?? true,
        showSignature: dto.showSignature ?? true,
        dateFormat: dto.dateFormat || 'dd/MM/yyyy',
        timezone: dto.timezone || 'Asia/Kolkata',
        decimalPrecision: dto.decimalPrecision || 2,
        geminiApiKey: dto.geminiApiKey,
        enableAi: dto.enableAi ?? true,
      },
    });
  }

  async createFinancialYear(tenantId: string, dto: CreateFinancialYearDto) {
    return this.prisma.financialYear.create({
      data: {
        companyId: tenantId,
        tenantId,
        name: dto.name,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
      },
    });
  }
}
