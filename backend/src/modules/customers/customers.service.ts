import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async listCustomers(tenantId: string, search?: string, status?: string) {
    const whereClause: any = {
      tenantId,
      deletedAt: null,
    };

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { businessName: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { customerCode: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.customer.findMany({
      where: whereClause,
      include: {
        contacts: { where: { deletedAt: null } },
        addresses: { where: { deletedAt: null } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getCustomer(tenantId: string, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        contacts: { where: { deletedAt: null } },
        addresses: { where: { deletedAt: null } },
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer record not found');
    }

    return customer;
  }

  async createCustomer(tenantId: string, dto: CreateCustomerDto, userId: string) {
    // Generate sequential customer code
    const count = await this.prisma.customer.count({
      where: { tenantId },
    });
    const customerCode = `CUS-2026-${String(count + 1).padStart(6, '0')}`;

    return this.prisma.$transaction(async (tx) => {
      const customer = await tx.customer.create({
        data: {
          tenantId,
          customerCode,
          customerType: dto.customerType,
          businessName: dto.businessName,
          displayName: dto.displayName,
          gstin: dto.gstin,
          pan: dto.pan,
          email: dto.email,
          phone: dto.phone,
          website: dto.website,
          creditLimit: dto.creditLimit,
          creditDays: dto.creditDays,
          createdBy: userId,
        },
      });

      if (dto.contacts && dto.contacts.length > 0) {
        await tx.customerContact.createMany({
          data: dto.contacts.map((contact) => ({
            customerId: customer.id,
            tenantId,
            name: contact.name,
            email: contact.email,
            phone: contact.phone,
            designation: contact.designation,
            isPrimary: contact.isPrimary || false,
          })),
        });
      }

      if (dto.addresses && dto.addresses.length > 0) {
        await tx.customerAddress.createMany({
          data: dto.addresses.map((addr) => ({
            customerId: customer.id,
            tenantId,
            addressType: addr.addressType,
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2,
            city: addr.city,
            state: addr.state,
            postalCode: addr.postalCode,
            country: addr.country,
            isDefault: addr.isDefault || false,
          })),
        });
      }

      return tx.customer.findUnique({
        where: { id: customer.id },
        include: { contacts: true, addresses: true },
      });
    });
  }

  async updateCustomer(tenantId: string, id: string, dto: UpdateCustomerDto, userId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!customer) {
      throw new NotFoundException('Customer record not found');
    }

    return this.prisma.customer.update({
      where: { id },
      data: {
        ...dto,
        updatedBy: userId,
      },
    });
  }

  async archiveCustomer(tenantId: string, id: string, userId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!customer) {
      throw new NotFoundException('Customer record not found');
    }

    // Soft delete / archive
    return this.prisma.customer.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: userId,
        status: 'ARCHIVED',
        isActive: false,
      },
    });
  }

  async importCustomers(tenantId: string, customersList: CreateCustomerDto[], userId: string) {
    let importedCount = 0;
    for (const dto of customersList) {
      await this.createCustomer(tenantId, dto, userId);
      importedCount++;
    }
    return { success: true, count: importedCount };
  }

  async exportCustomers(tenantId: string) {
    return this.prisma.customer.findMany({
      where: { tenantId, deletedAt: null },
      select: {
        customerCode: true,
        businessName: true,
        displayName: true,
        email: true,
        phone: true,
        gstin: true,
      },
    });
  }
}
