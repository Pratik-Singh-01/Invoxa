import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  async listSuppliers(tenantId: string, search?: string, status?: string) {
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
        { supplierCode: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.supplier.findMany({
      where: whereClause,
      include: {
        contacts: { where: { deletedAt: null } },
        addresses: { where: { deletedAt: null } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getSupplier(tenantId: string, id: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        contacts: { where: { deletedAt: null } },
        addresses: { where: { deletedAt: null } },
      },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier record not found');
    }

    return supplier;
  }

  async createSupplier(tenantId: string, dto: CreateSupplierDto, userId: string) {
    const count = await this.prisma.supplier.count({
      where: { tenantId },
    });
    const supplierCode = `SUP-2026-${String(count + 1).padStart(6, '0')}`;

    return this.prisma.$transaction(async (tx) => {
      const supplier = await tx.supplier.create({
        data: {
          tenantId,
          supplierCode,
          supplierType: dto.supplierType,
          businessName: dto.businessName,
          displayName: dto.displayName,
          gstin: dto.gstin,
          pan: dto.pan,
          email: dto.email,
          phone: dto.phone,
          website: dto.website,
          paymentTerms: dto.paymentTerms,
          createdBy: userId,
        },
      });

      if (dto.contacts && dto.contacts.length > 0) {
        await tx.supplierContact.createMany({
          data: dto.contacts.map((contact) => ({
            supplierId: supplier.id,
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
        await tx.supplierAddress.createMany({
          data: dto.addresses.map((addr) => ({
            supplierId: supplier.id,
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

      return tx.supplier.findUnique({
        where: { id: supplier.id },
        include: { contacts: true, addresses: true },
      });
    });
  }

  async updateSupplier(tenantId: string, id: string, dto: UpdateSupplierDto, userId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier record not found');
    }

    return this.prisma.supplier.update({
      where: { id },
      data: {
        ...dto,
        updatedBy: userId,
      },
    });
  }

  async archiveSupplier(tenantId: string, id: string, userId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier record not found');
    }

    // Soft delete
    return this.prisma.supplier.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: userId,
        status: 'ARCHIVED',
        isActive: false,
      },
    });
  }
}
