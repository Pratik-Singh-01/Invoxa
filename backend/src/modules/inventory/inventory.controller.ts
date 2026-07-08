import { Controller, Get, Post, Body, UseGuards, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { CreateOpeningStockDto, CreateStockAdjustmentDto } from './dto/inventory.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Inventory')
@Controller('inventory')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'List all stock balances in inventory' })
  async listInventory(@CurrentUser() user: ICurrentUser) {
    const data = await this.inventoryService.listInventory(user.tenantId);
    return {
      success: true,
      message: 'Inventory records retrieved successfully',
      data,
    };
  }

  @Get('movements')
  @ApiOperation({ summary: 'List stock movement historical logs' })
  @ApiQuery({ name: 'productId', required: false })
  async getMovements(@CurrentUser() user: ICurrentUser, @Query('productId') productId?: string) {
    const data = await this.inventoryService.getMovements(user.tenantId, productId);
    return {
      success: true,
      message: 'Stock movement history retrieved successfully',
      data,
    };
  }

  @Post('opening-stock')
  @ApiOperation({ summary: 'Initialize opening stock values for a product' })
  async setOpeningStock(@CurrentUser() user: ICurrentUser, @Body() dto: CreateOpeningStockDto) {
    const data = await this.inventoryService.setOpeningStock(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Opening stock configured successfully',
      data,
    };
  }

  @Post('adjustment')
  @ApiOperation({ summary: 'Perform stock correction adjustment (ADD, SUBTRACT, SET)' })
  async adjustStock(@CurrentUser() user: ICurrentUser, @Body() dto: CreateStockAdjustmentDto) {
    const data = await this.inventoryService.adjustStock(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Stock adjustment logged successfully',
      data,
    };
  }

  @Get('low-stock')
  @ApiOperation({ summary: 'List products falling below defined minimum stock thresholds' })
  async getLowStock(@CurrentUser() user: ICurrentUser) {
    const data = await this.inventoryService.getLowStock(user.tenantId);
    return {
      success: true,
      message: 'Low stock items identified successfully',
      data,
    };
  }

  @Get('dead-stock')
  @ApiOperation({ summary: 'List slow-moving products with zero activity in 90 days' })
  async getDeadStock(@CurrentUser() user: ICurrentUser) {
    const data = await this.inventoryService.getDeadStock(user.tenantId);
    return {
      success: true,
      message: 'Dead stock items identified successfully',
      data,
    };
  }
}
