import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async searchAll(tenantId: string, q: string) {
    if (!q || q.trim() === '') {
      return {
        products: [],
        customers: [],
        suppliers: [],
        invoices: [],
        quotations: [],
        purchaseOrders: [],
      };
    }

    const query = q.trim();

    const [products, customers, suppliers, invoices, quotations, purchaseOrders] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          tenantId,
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { sku: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 8,
      }),
      this.prisma.customer.findMany({
        where: {
          tenantId,
          OR: [
            { businessName: { contains: query, mode: 'insensitive' } },
            { displayName: { contains: query, mode: 'insensitive' } },
            { customerCode: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 8,
      }),
      this.prisma.supplier.findMany({
        where: {
          tenantId,
          OR: [
            { businessName: { contains: query, mode: 'insensitive' } },
            { displayName: { contains: query, mode: 'insensitive' } },
            { supplierCode: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 8,
      }),
      this.prisma.invoice.findMany({
        where: {
          tenantId,
          OR: [
            { invoiceNumber: { contains: query, mode: 'insensitive' } },
            { customer: { businessName: { contains: query, mode: 'insensitive' } } },
          ],
        },
        include: {
          customer: {
            select: { businessName: true }
          }
        },
        take: 8,
      }),
      this.prisma.quotation.findMany({
        where: {
          tenantId,
          OR: [
            { quotationNumber: { contains: query, mode: 'insensitive' } },
            { customer: { businessName: { contains: query, mode: 'insensitive' } } },
          ],
        },
        include: {
          customer: {
            select: { businessName: true }
          }
        },
        take: 8,
      }),
      this.prisma.purchaseOrder.findMany({
        where: {
          tenantId,
          OR: [
            { poNumber: { contains: query, mode: 'insensitive' } },
            { supplier: { businessName: { contains: query, mode: 'insensitive' } } },
          ],
        },
        include: {
          supplier: {
            select: { businessName: true }
          }
        },
        take: 8,
      }),
    ]);

    return {
      products,
      customers,
      suppliers,
      invoices,
      quotations,
      purchaseOrders,
    };
  }
}
