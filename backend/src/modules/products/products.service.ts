import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(tenantId: string, search?: string, status?: string) {
    const whereClause: any = {
      tenantId,
      deletedAt: null,
    };

    if (status) {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.product.findMany({
      where: whereClause,
      include: {
        prices: true,
        images: true,
        barcodes: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProduct(tenantId: string, id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        prices: true,
        images: true,
        barcodes: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product record not found');
    }

    return product;
  }

  async createProduct(tenantId: string, dto: CreateProductDto, userId: string) {
    // Check duplicate SKU
    const existingProduct = await this.prisma.product.findFirst({
      where: { tenantId, sku: dto.sku, deletedAt: null },
    });
    if (existingProduct) {
      throw new ConflictException('Product SKU already exists in this company catalog');
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          tenantId,
          sku: dto.sku,
          name: dto.name,
          description: dto.description,
          productType: dto.productType,
          hsnCode: dto.hsnCode,
          createdBy: userId,
        },
      });

      // Save Default Price
      await tx.productPrice.create({
        data: {
          productId: product.id,
          tenantId,
          priceType: 'RETAIL',
          amount: dto.price,
        },
      });

      // Save Barcode if provided
      if (dto.barcode) {
        await tx.productBarcode.create({
          data: {
            productId: product.id,
            tenantId,
            barcode: dto.barcode,
            barcodeType: dto.barcodeType || 'EAN13',
          },
        });
      }

      return tx.product.findUnique({
        where: { id: product.id },
        include: { prices: true, barcodes: true },
      });
    });
  }

  async updateProduct(tenantId: string, id: string, dto: UpdateProductDto, userId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException('Product record not found');
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        updatedBy: userId,
      },
    });
  }

  async deleteProduct(tenantId: string, id: string, userId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException('Product record not found');
    }

    // Soft delete
    return this.prisma.product.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: userId,
        status: 'ARCHIVED',
        isActive: false,
      },
    });
  }

  async importProducts(tenantId: string, productsList: CreateProductDto[], userId: string) {
    let importedCount = 0;
    for (const dto of productsList) {
      await this.createProduct(tenantId, dto, userId);
      importedCount++;
    }
    return { success: true, count: importedCount };
  }

  async exportProducts(tenantId: string) {
    return this.prisma.product.findMany({
      where: { tenantId, deletedAt: null },
      select: {
        sku: true,
        name: true,
        productType: true,
        hsnCode: true,
      },
    });
  }

  async saveImagePath(productId: string, tenantId: string, filePath: string) {
    return this.prisma.productImage.create({
      data: {
        productId,
        tenantId,
        imageUrl: filePath,
        isPrimary: true,
      },
    });
  }

  async saveBarcode(productId: string, tenantId: string, barcode: string) {
    return this.prisma.productBarcode.create({
      data: {
        productId,
        tenantId,
        barcode,
        barcodeType: 'CODE128',
      },
    });
  }
}
