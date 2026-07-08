import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateQuotationDto, UpdateQuotationDto } from './dto/quotation.dto';

@Injectable()
export class QuotationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listQuotations(tenantId: string, search?: string, status?: string) {
    const whereClause: any = {
      tenantId,
      deletedAt: null,
    };

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { quotationNumber: { contains: search, mode: 'insensitive' } },
        { customer: { businessName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.quotation.findMany({
      where: whereClause,
      include: {
        customer: {
          select: { businessName: true, displayName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getQuotation(tenantId: string, id: string) {
    const quotation = await this.prisma.quotation.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        customer: true,
        items: {
          include: {
            product: {
              select: { sku: true, name: true, productType: true },
            },
          },
        },
      },
    });

    if (!quotation) {
      throw new NotFoundException('Quotation not found');
    }

    return quotation;
  }

  async createQuotation(tenantId: string, dto: CreateQuotationDto, userId: string) {
    // 1. Get Prefix from Company Settings
    const settings = await this.prisma.companySettings.findFirst({
      where: { tenantId },
    });
    const prefix = settings?.quotationPrefix || 'QT';

    const count = await this.prisma.quotation.count({
      where: { tenantId },
    });
    const quotationNumber = `${prefix}-2026-${String(count + 1).padStart(6, '0')}`;

    // 2. Compute Totals
    let subTotal = 0;
    let taxTotal = 0;
    let grandTotal = 0;

    const mappedItems = dto.items.map((item) => {
      const taxRate = item.taxRate || 0;
      const itemSub = item.quantity * item.unitPrice;
      const itemTax = itemSub * (taxRate / 100);
      const itemTotal = itemSub + itemTax;

      subTotal += itemSub;
      taxTotal += itemTax;
      grandTotal += itemTotal;

      return {
        tenantId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate,
        taxAmount: itemTax,
        totalAmount: itemTotal,
      };
    });

    return this.prisma.$transaction(async (tx) => {
      const quotation = await tx.quotation.create({
        data: {
          tenantId,
          quotationNumber,
          customerId: dto.customerId,
          date: new Date(dto.date),
          expiryDate: new Date(dto.expiryDate),
          subTotal,
          taxTotal,
          grandTotal,
          status: 'DRAFT',
          createdBy: userId,
        },
      });

      // Save Quotation Items
      await tx.quotationItem.createMany({
        data: mappedItems.map((mi) => ({
          ...mi,
          quotationId: quotation.id,
        })),
      });

      return tx.quotation.findUnique({
        where: { id: quotation.id },
        include: { items: true },
      });
    });
  }

  async updateQuotation(tenantId: string, id: string, dto: UpdateQuotationDto, userId: string) {
    const quotation = await this.prisma.quotation.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!quotation) {
      throw new NotFoundException('Quotation not found');
    }

    const data: any = {
      updatedBy: userId,
    };

    if (dto.status) data.status = dto.status;
    if (dto.expiryDate) data.expiryDate = new Date(dto.expiryDate);

    return this.prisma.quotation.update({
      where: { id },
      data,
    });
  }

  async approveQuotation(tenantId: string, id: string, userId: string) {
    const quotation = await this.prisma.quotation.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!quotation) {
      throw new NotFoundException('Quotation not found');
    }

    if (quotation.status !== 'DRAFT' && quotation.status !== 'SENT') {
      throw new BadRequestException('Quotation is already processed and cannot be approved');
    }

    return this.prisma.quotation.update({
      where: { id },
      data: {
        status: 'ACCEPTED',
        updatedBy: userId,
      },
    });
  }

  async archiveQuotation(tenantId: string, id: string, userId: string) {
    const quotation = await this.prisma.quotation.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!quotation) {
      throw new NotFoundException('Quotation not found');
    }

    return this.prisma.quotation.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: userId,
        status: 'REJECTED',
      },
    });
  }

  async convertToInvoice(tenantId: string, id: string, userId: string) {
    const quotation = await this.prisma.quotation.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { items: true },
    });

    if (!quotation) {
      throw new NotFoundException('Quotation not found');
    }

    if (quotation.status === 'CONVERTED') {
      throw new BadRequestException('Quotation has already been converted to an Invoice');
    }

    if (quotation.status !== 'ACCEPTED') {
      throw new BadRequestException('Only approved quotations can be converted to Invoices');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Get Prefix from Company Settings
      const settings = await tx.companySettings.findFirst({
        where: { tenantId },
      });
      const prefix = settings?.invoicePrefix || 'INV';

      const count = await tx.invoice.count({
        where: { tenantId },
      });
      const invoiceNumber = `${prefix}-2026-${String(count + 1).padStart(6, '0')}`;

      // 2. Create the Invoice
      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          invoiceNumber,
          customerId: quotation.customerId,
          date: new Date(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days default due date
          subTotal: quotation.subTotal,
          taxTotal: quotation.taxTotal,
          grandTotal: quotation.grandTotal,
          amountPaid: 0,
          amountDue: quotation.grandTotal,
          paymentStatus: 'UNPAID',
          status: 'DRAFT',
          createdBy: userId,
        },
      });

      // 3. Create Invoice Items
      const invoiceItemsData = quotation.items.map((item) => ({
        tenantId,
        invoiceId: invoice.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        taxAmount: item.taxAmount,
        totalAmount: item.totalAmount,
      }));

      await tx.invoiceItem.createMany({
        data: invoiceItemsData,
      });

      // 4. Track Inventory Stock Decrease (Physical GOODS productType items only)
      for (const item of quotation.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (product && product.productType === 'GOODS') {
          // Adjust stock
          const stock = await tx.stock.findUnique({
            where: { productId: item.productId },
          });

          if (stock) {
            const newQty = Number(stock.quantity) - Number(item.quantity);
            if (newQty < 0) {
              throw new BadRequestException(`Insufficient inventory stock for SKU: ${product.sku}`);
            }

            await tx.stock.update({
              where: { id: stock.id },
              data: { quantity: newQty },
            });

            // Create Stock Movement log
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                tenantId,
                movementType: 'OUT',
                quantity: item.quantity,
                referenceType: 'SALES_INVOICE',
                referenceId: invoice.id,
                createdBy: userId,
              },
            });
          }
        }
      }

      // 5. Mark Quotation as Converted
      await tx.quotation.update({
        where: { id },
        data: {
          status: 'CONVERTED',
          updatedBy: userId,
        },
      });

      return {
        success: true,
        message: 'Quotation converted successfully',
        convertedTo: invoice.invoiceNumber,
      };
    });
  }
}
