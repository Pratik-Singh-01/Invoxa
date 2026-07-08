import { Injectable, ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateOpeningStockDto, CreateStockAdjustmentDto } from './dto/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listInventory(tenantId: string) {
    return this.prisma.stock.findMany({
      where: { tenantId },
      include: {
        product: {
          select: {
            sku: true,
            name: true,
            productType: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getMovements(tenantId: string, productId?: string) {
    const whereClause: any = { tenantId };
    if (productId) {
      whereClause.productId = productId;
    }
    return this.prisma.stockMovement.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
  }

  async setOpeningStock(tenantId: string, dto: CreateOpeningStockDto, userId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, tenantId, deletedAt: null },
    });
    if (!product) {
      throw new NotFoundException('Product not found in company catalog');
    }

    const existingStock = await this.prisma.stock.findUnique({
      where: { productId: dto.productId },
    });
    if (existingStock) {
      throw new ConflictException('Opening stock has already been configured for this product');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Create Stock
      const stock = await tx.stock.create({
        data: {
          productId: dto.productId,
          tenantId,
          quantity: dto.quantity,
          minLevel: 5, // Default low stock alert threshold
        },
      });

      // 2. Create Stock Movement Log
      await tx.stockMovement.create({
        data: {
          productId: dto.productId,
          tenantId,
          movementType: 'OPENING_STOCK',
          quantity: dto.quantity,
          createdBy: userId,
        },
      });

      return stock;
    });
  }

  async adjustStock(tenantId: string, dto: CreateStockAdjustmentDto, userId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, tenantId, deletedAt: null },
    });
    if (!product) {
      throw new NotFoundException('Product not found in company catalog');
    }

    let stock = await this.prisma.stock.findUnique({
      where: { productId: dto.productId },
    });

    // Create stock placeholder if it doesn't exist yet
    if (!stock) {
      stock = await this.prisma.stock.create({
        data: {
          productId: dto.productId,
          tenantId,
          quantity: 0,
        },
      });
    }

    const currentQty = Number(stock.quantity);
    let newQty = currentQty;

    if (dto.adjustmentType === 'ADD') {
      newQty = currentQty + dto.quantity;
    } else if (dto.adjustmentType === 'SUBTRACT') {
      newQty = currentQty - dto.quantity;
    } else if (dto.adjustmentType === 'SET') {
      newQty = dto.quantity;
    } else {
      throw new BadRequestException('Invalid adjustment type: must be ADD, SUBTRACT, or SET');
    }

    // Business rule: Stock never becomes negative
    if (newQty < 0) {
      throw new BadRequestException('Operation rejected: Stock balance cannot fall below zero');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Update Stock
      const updatedStock = await tx.stock.update({
        where: { id: stock.id },
        data: { quantity: newQty },
      });

      // 2. Create Stock Movement
      await tx.stockMovement.create({
        data: {
          productId: dto.productId,
          tenantId,
          movementType: 'ADJUSTMENT',
          quantity: dto.quantity,
          referenceType: 'ADJUSTMENT',
          referenceId: stock.id,
          createdBy: userId,
        },
      });

      // 3. Create Stock Adjustment details
      await tx.stockAdjustment.create({
        data: {
          productId: dto.productId,
          tenantId,
          adjustmentType: dto.adjustmentType,
          quantity: dto.quantity,
          reason: dto.reason,
          createdBy: userId,
        },
      });

      return updatedStock;
    });
  }

  async getLowStock(tenantId: string) {
    // Return stocks where quantity <= minLevel
    return this.prisma.stock.findMany({
      where: {
        tenantId,
        quantity: { lte: this.prisma.stock.fields.minLevel },
      },
      include: {
        product: {
          select: { sku: true, name: true },
        },
      },
    });
  }

  async getDeadStock(tenantId: string) {
    // Dead stock simulation: stocks with no movements in last 90 days
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const activeProducts = await this.prisma.stockMovement.findMany({
      where: {
        tenantId,
        createdAt: { gte: ninetyDaysAgo },
      },
      select: { productId: true },
      distinct: ['productId'],
    });

    const activeProductIds = activeProducts.map((p) => p.productId);

    return this.prisma.stock.findMany({
      where: {
        tenantId,
        productId: { notIn: activeProductIds },
      },
      include: {
        product: {
          select: { sku: true, name: true },
        },
      },
    });
  }
}
