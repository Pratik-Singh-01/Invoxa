import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateInvoiceDto, CreatePaymentDto, UpdateInvoiceDto } from './dto/invoice.dto';

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async listInvoices(tenantId: string, search?: string, status?: string) {
    const whereClause: any = {
      tenantId,
      deletedAt: null,
    };

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { invoiceNumber: { contains: search, mode: 'insensitive' } },
        { customer: { businessName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.invoice.findMany({
      where: whereClause,
      include: {
        customer: {
          select: { businessName: true, displayName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getInvoice(tenantId: string, id: string) {
    const invoice = await this.prisma.invoice.findFirst({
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
        payments: true,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice record not found');
    }

    return invoice;
  }

  async createInvoice(tenantId: string, dto: CreateInvoiceDto, userId: string) {
    // 1. Get Prefix from Company Settings
    const settings = await this.prisma.companySettings.findFirst({
      where: { tenantId },
    });
    const prefix = settings?.invoicePrefix || 'INV';

    const count = await this.prisma.invoice.count({
      where: { tenantId },
    });
    const invoiceNumber = `${prefix}-2026-${String(count + 1).padStart(6, '0')}`;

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
      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          invoiceNumber,
          customerId: dto.customerId,
          date: new Date(dto.date),
          dueDate: new Date(dto.dueDate),
          subTotal,
          taxTotal,
          grandTotal,
          amountPaid: 0,
          amountDue: grandTotal,
          paymentStatus: 'UNPAID',
          status: 'DRAFT',
          createdBy: userId,
        },
      });

      // Save Invoice Items
      await tx.invoiceItem.createMany({
        data: mappedItems.map((mi) => ({
          ...mi,
          invoiceId: invoice.id,
        })),
      });

      // Track Inventory Stock Decrease (Physical GOODS productType items only)
      for (const item of dto.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (product && product.productType === 'GOODS') {
          // Adjust stock
          const stock = await tx.stock.findUnique({
            where: { productId: item.productId },
          });

          if (stock) {
            const newQty = Number(stock.quantity) - item.quantity;
            // Note: If newQty < 0 we still allow it but throw alert/warning or block depending on strict settings.
            // As per business rule: Stock never becomes negative. Let's block it if it goes below zero.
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

      return tx.invoice.findUnique({
        where: { id: invoice.id },
        include: { items: true },
      });
    });
  }

  async recordPayment(tenantId: string, invoiceId: string, dto: CreatePaymentDto, userId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, tenantId, deletedAt: null },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    const currentPaid = Number(invoice.amountPaid);
    const totalDue = Number(invoice.grandTotal);
    const newPaid = currentPaid + dto.amount;

    if (newPaid > totalDue) {
      throw new BadRequestException('Transaction rejected: Payment amount exceeds outstanding due balance');
    }

    const newDue = totalDue - newPaid;
    let paymentStatus = 'UNPAID';
    if (newPaid === totalDue) {
      paymentStatus = 'PAID';
    } else if (newPaid > 0) {
      paymentStatus = 'PARTIAL';
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Create Payment Log
      const payment = await tx.invoicePayment.create({
        data: {
          invoiceId,
          tenantId,
          amount: dto.amount,
          paymentDate: new Date(),
          paymentMode: dto.paymentMode,
          referenceNumber: dto.referenceNumber,
          createdBy: userId,
        },
      });

      // 2. Update Invoice Status & Balances
      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          amountPaid: newPaid,
          amountDue: newDue,
          paymentStatus,
          status: paymentStatus === 'PAID' ? 'SENT' : invoice.status,
        },
      });

      return payment;
    });
  }

  async voidInvoice(tenantId: string, id: string, userId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    // Business rule: Paid invoices cannot be voided
    if (Number(invoice.amountPaid) > 0) {
      throw new BadRequestException('Paid invoices cannot be voided.');
    }

    return this.prisma.$transaction(async (tx) => {
      // Restore Inventory Stock for Goods products
      const items = await tx.invoiceItem.findMany({
        where: { invoiceId: id },
      });

      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (product && product.productType === 'GOODS') {
          const stock = await tx.stock.findUnique({
            where: { productId: item.productId },
          });

          if (stock) {
            await tx.stock.update({
              where: { id: stock.id },
              data: { quantity: Number(stock.quantity) + Number(item.quantity) },
            });

            // Create Return Stock Movement log
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                tenantId,
                movementType: 'RETURN',
                quantity: item.quantity,
                referenceType: 'SALES_INVOICE',
                referenceId: id,
                createdBy: userId,
              },
            });
          }
        }
      }

      return tx.invoice.update({
        where: { id },
        data: {
          status: 'VOID',
          updatedBy: userId,
        },
      });
    });
  }

  async registerEInvoice(tenantId: string, id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { customer: true },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === 'VOID') {
      throw new BadRequestException('Cannot register voided invoice');
    }

    // Mock IRN registry generation (64 character mock hash)
    const mockIrn = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

    return this.prisma.invoice.update({
      where: { id },
      data: {
        einvoiceStatus: 'REGISTERED',
        irn: mockIrn,
      },
      include: {
        customer: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });
  }

  async sendInvoiceEmail(tenantId: string, invoiceId: string, recipient: string, subject: string, message: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, tenantId, deletedAt: null },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    // Simulate SMTP / Email Dispatch
    console.log(`========================================`);
    console.log(`SIMULATED EMAIL DISPATCH (DEV MODE)`);
    console.log(`To: ${recipient}`);
    console.log(`Subject: ${subject}`);
    console.log(`Message:\n${message}`);
    console.log(`Attachment: PDF generated for Invoice #${invoice.invoiceNumber}`);
    console.log(`========================================`);

    // Create email history record & update invoice status to SENT
    return this.prisma.$transaction(async (tx) => {
      await tx.emailHistory.create({
        data: {
          tenantId,
          invoiceId,
          recipient,
          subject,
          message,
        },
      });

      return tx.invoice.update({
        where: { id: invoiceId },
        data: {
          status: 'SENT',
        },
      });
    });
  }

  async getEmailHistory(tenantId: string, invoiceId: string) {
    return this.prisma.emailHistory.findMany({
      where: { invoiceId, tenantId },
      orderBy: { sentAt: 'desc' },
    });
  }
}

