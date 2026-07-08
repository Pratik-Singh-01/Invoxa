import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSalesReport(tenantId: string, startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date('2026-01-01');
    const end = endDate ? new Date(endDate) : new Date('2026-12-31');

    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        deletedAt: null,
        date: { gte: start, lte: end },
      },
    });

    const totalSales = invoices.reduce((sum, inv) => sum + Number(inv.grandTotal), 0);
    const totalCollected = invoices.reduce((sum, inv) => sum + Number(inv.amountPaid), 0);
    const totalOutstanding = invoices.reduce((sum, inv) => sum + Number(inv.amountDue), 0);

    return {
      totalSales,
      totalCollected,
      totalOutstanding,
      invoiceCount: invoices.length,
      averageInvoiceValue: invoices.length > 0 ? totalSales / invoices.length : 0,
    };
  }

  async getPurchaseReport(tenantId: string, startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date('2026-01-01');
    const end = endDate ? new Date(endDate) : new Date('2026-12-31');

    const pos = await this.prisma.purchaseOrder.findMany({
      where: {
        tenantId,
        deletedAt: null,
        date: { gte: start, lte: end },
      },
    });

    const totalPurchases = pos.reduce((sum, po) => sum + Number(po.grandTotal), 0);
    const receivedCount = pos.filter((po) => po.status === 'RECEIVED').length;

    return {
      totalPurchases,
      purchaseCount: pos.length,
      receivedCount,
      pendingCount: pos.length - receivedCount,
    };
  }

  async getInventoryValueReport(tenantId: string) {
    const stocks = await this.prisma.stock.findMany({
      where: { tenantId },
      include: {
        product: {
          include: {
            prices: {
              where: { priceType: 'RETAIL' },
            },
          },
        },
      },
    });

    let totalValue = 0;
    let totalItemsCount = 0;
    const itemsBreakdown = stocks.map((st) => {
      const unitCost = Number(st.product?.prices?.[0]?.amount || 0);
      const value = Number(st.quantity) * unitCost;

      totalValue += value;
      totalItemsCount += Number(st.quantity);

      return {
        sku: st.product.sku,
        name: st.product.name,
        qty: Number(st.quantity),
        unitCost,
        totalValue: value,
      };
    });

    return {
      totalValue,
      totalItemsCount,
      uniqueSkusCount: stocks.length,
      items: itemsBreakdown,
    };
  }

  async getGstReport(tenantId: string, startDate?: string, endDate?: string) {
    const start = startDate ? new Date(startDate) : new Date('2026-01-01');
    const end = endDate ? new Date(endDate) : new Date('2026-12-31');

    // Outward tax collected (Sales)
    const salesInvoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        deletedAt: null,
        date: { gte: start, lte: end },
        status: { not: 'VOID' },
      },
    });
    const outwardGstCollected = salesInvoices.reduce((sum, inv) => sum + Number(inv.taxTotal), 0);
    const totalOutwardTaxableSales = salesInvoices.reduce((sum, inv) => sum + Number(inv.subTotal), 0);

    // Inward tax paid (Purchases)
    const purchaseOrders = await this.prisma.purchaseOrder.findMany({
      where: {
        tenantId,
        deletedAt: null,
        date: { gte: start, lte: end },
        status: 'RECEIVED',
      },
    });
    const inwardGstPaid = purchaseOrders.reduce((sum, po) => sum + Number(po.taxTotal), 0);
    const totalInwardTaxablePurchases = purchaseOrders.reduce((sum, po) => sum + Number(po.subTotal), 0);

    return {
      totalOutwardTaxableSales,
      outwardGstCollected,
      totalInwardTaxablePurchases,
      inwardGstPaid,
      netGstPayable: outwardGstCollected - inwardGstPaid,
    };
  }

  async getProfitLoss(tenantId: string, startDate?: string, endDate?: string) {
    const sales = await this.getSalesReport(tenantId, startDate, endDate);
    const purchases = await this.getPurchaseReport(tenantId, startDate, endDate);

    const grossProfit = sales.totalSales - purchases.totalPurchases;
    const netProfitMargin = sales.totalSales > 0 ? (grossProfit / sales.totalSales) * 100 : 0;

    return {
      revenue: sales.totalSales,
      cogs: purchases.totalPurchases,
      grossProfit,
      netProfitMargin,
    };
  }

  async getAuditReport(tenantId: string, startDate?: string, endDate?: string) {
    return [];
  }
}
