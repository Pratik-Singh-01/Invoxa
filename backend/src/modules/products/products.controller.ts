import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiConsumes, ApiBody, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Products')
@Controller('products')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'List all products with search and status filters' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  async listProducts(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const data = await this.productsService.listProducts(user.tenantId, search, status);
    return {
      success: true,
      message: 'Products catalog retrieved successfully',
      data,
    };
  }

  @Get('export')
  @ApiOperation({ summary: 'Export all company products catalog' })
  async exportProducts(@CurrentUser() user: ICurrentUser) {
    const data = await this.productsService.exportProducts(user.tenantId);
    return {
      success: true,
      message: 'Products catalog exported successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve specific product details by ID' })
  async getProduct(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.productsService.getProduct(user.tenantId, id);
    return {
      success: true,
      message: 'Product retrieved successfully',
      data,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Add a new product or service' })
  async createProduct(@CurrentUser() user: ICurrentUser, @Body() dto: CreateProductDto) {
    const data = await this.productsService.createProduct(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Product created successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update specific product details' })
  async updateProduct(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    const data = await this.productsService.updateProduct(user.tenantId, id, dto, user.id);
    return {
      success: true,
      message: 'Product updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete / Archive a product account' })
  async deleteProduct(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.productsService.deleteProduct(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Product archived successfully',
      data: null,
    };
  }

  @Post('import')
  @ApiOperation({ summary: 'Import product records in batch' })
  async importProducts(@CurrentUser() user: ICurrentUser, @Body('products') list: CreateProductDto[]) {
    const data = await this.productsService.importProducts(user.tenantId, list, user.id);
    return {
      success: true,
      message: 'Batch import completed successfully',
      data,
    };
  }

  @Post(':id/images')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload and attach catalog image to product' })
  async uploadImage(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @UploadedFile() file: any
  ) {
    const filePath = `/uploads/products/${user.tenantId}-${id}-${file?.originalname || 'product.png'}`;
    const data = await this.productsService.saveImagePath(id, user.tenantId, filePath);
    return {
      success: true,
      message: 'Product image uploaded successfully',
      data,
    };
  }

  @Post(':id/barcode')
  @ApiOperation({ summary: 'Generate and associate barcode' })
  async saveBarcode(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body('barcode') barcode: string
  ) {
    const data = await this.productsService.saveBarcode(id, user.tenantId, barcode);
    return {
      success: true,
      message: 'Barcode associated successfully',
      data,
    };
  }
}
