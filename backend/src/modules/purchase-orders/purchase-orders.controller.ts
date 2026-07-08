import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePurchaseOrderDto, UpdatePurchaseOrderDto } from './dto/purchase-order.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Purchase Orders')
@Controller('purchase-orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrdersService: PurchaseOrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List all company purchase orders' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  async listPurchaseOrders(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const data = await this.purchaseOrdersService.listPurchaseOrders(user.tenantId, search, status);
    return {
      success: true,
      message: 'Purchase orders retrieved successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve specific purchase order details by ID' })
  async getPurchaseOrder(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.purchaseOrdersService.getPurchaseOrder(user.tenantId, id);
    return {
      success: true,
      message: 'Purchase order details retrieved successfully',
      data,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new purchase order document' })
  async createPurchaseOrder(@CurrentUser() user: ICurrentUser, @Body() dto: CreatePurchaseOrderDto) {
    const data = await this.purchaseOrdersService.createPurchaseOrder(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Purchase order created successfully in DRAFT status',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update purchase order metadata' })
  async updatePurchaseOrder(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseOrderDto,
  ) {
    const data = await this.purchaseOrdersService.updatePurchaseOrder(user.tenantId, id, dto, user.id);
    return {
      success: true,
      message: 'Purchase order details updated successfully',
      data,
    };
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve purchase order (sets state to APPROVED)' })
  async approvePurchaseOrder(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.purchaseOrdersService.approvePurchaseOrder(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Purchase order approved successfully',
      data,
    };
  }

  @Post(':id/receive')
  @ApiOperation({ summary: 'Receive purchase order (increases physical inventory counts)' })
  async receivePurchaseOrder(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.purchaseOrdersService.receivePurchaseOrder(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Purchase order items successfully received and logged to stock',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Void / Cancel a purchase order' })
  async voidPurchaseOrder(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.purchaseOrdersService.voidPurchaseOrder(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Purchase order cancelled successfully',
      data: null,
    };
  }
}
