import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreatePurchaseOrderDto, UpdatePurchaseOrderDto } from './dto/purchase-order.dto';

@Injectable()
export class PurchaseOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async listPurchaseOrders(tenantId: string, search?: string, status?: string) {
    const whereClause: any = {
      tenantId,
      deletedAt: null,
    };

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { poNumber: { contains: search, mode: 'insensitive' } },
        { supplier: { businessName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.purchaseOrder.findMany({
      where: whereClause,
      include: {
        supplier: {
          select: { businessName: true, displayName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPurchaseOrder(tenantId: string, id: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        supplier: true,
        items: {
          include: {
            product: {
              select: { sku: true, name: true, productType: true },
            },
          },
        },
      },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }

    return po;
  }

  async createPurchaseOrder(tenantId: string, dto: CreatePurchaseOrderDto, userId: string) {
    // 1. Get Prefix from Company Settings
    const settings = await this.prisma.companySettings.findFirst({
      where: { tenantId },
    });
    const prefix = settings?.purchaseOrderPrefix || 'PO';

    const count = await this.prisma.purchaseOrder.count({
      where: { tenantId },
    });
    const poNumber = `${prefix}-2026-${String(count + 1).padStart(6, '0')}`;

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
      const po = await tx.purchaseOrder.create({
        data: {
          tenantId,
          poNumber,
          supplierId: dto.supplierId,
          date: new Date(dto.date),
          deliveryDate: new Date(dto.deliveryDate),
          subTotal,
          taxTotal,
          grandTotal,
          status: 'DRAFT',
          createdBy: userId,
        },
      });

      // Save PO Items
      await tx.purchaseOrderItem.createMany({
        data: mappedItems.map((mi) => ({
          ...mi,
          purchaseOrderId: po.id,
        })),
      });

      return tx.purchaseOrder.findUnique({
        where: { id: po.id },
        include: { items: true },
      });
    });
  }

  async updatePurchaseOrder(tenantId: string, id: string, dto: UpdatePurchaseOrderDto, userId: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }

    const data: any = {
      updatedBy: userId,
    };

    if (dto.status) data.status = dto.status;
    if (dto.deliveryDate) data.deliveryDate = new Date(dto.deliveryDate);

    return this.prisma.purchaseOrder.update({
      where: { id },
      data,
    });
  }

  async approvePurchaseOrder(tenantId: string, id: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }

    if (po.status !== 'DRAFT') {
      throw new BadRequestException('Only draft purchase orders can be approved');
    }

    return this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'APPROVED',
        updatedBy: userId,
      },
    });
  }

  async receivePurchaseOrder(tenantId: string, id: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { items: true },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }

    if (po.status !== 'APPROVED') {
      throw new BadRequestException('Only approved purchase orders can be received');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Mark PO as RECEIVED
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          status: 'RECEIVED',
          updatedBy: userId,
        },
      });

      // 2. Increase Inventory Stock for GOODS products
      for (const item of po.items) {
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
          } else {
            await tx.stock.create({
              data: {
                productId: item.productId,
                tenantId,
                quantity: item.quantity,
              },
            });
          }

          // Create IN Stock Movement log
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              tenantId,
              movementType: 'IN',
              quantity: item.quantity,
              referenceType: 'PURCHASE_BILL',
              referenceId: id,
              createdBy: userId,
            },
          });
        }
      }

      return {
        success: true,
        message: 'Stock received and inventory counts updated',
      };
    });
  }

  async voidPurchaseOrder(tenantId: string, id: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }

    if (po.status === 'RECEIVED') {
      throw new BadRequestException('Received purchase orders cannot be cancelled');
    }

    return this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        updatedBy: userId,
      },
    });
  }
}
