import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Reports & Analytics')
@Controller('reports')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales')
  @ApiOperation({ summary: 'Generate outward sales distribution summary report' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getSalesReport(
    @CurrentUser() user: ICurrentUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const data = await this.reportsService.getSalesReport(user.tenantId, startDate, endDate);
    return {
      success: true,
      message: 'Sales distribution report compiled',
      data,
    };
  }

  @Get('purchase')
  @ApiOperation({ summary: 'Generate inward purchase procurement report' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getPurchaseReport(
    @CurrentUser() user: ICurrentUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const data = await this.reportsService.getPurchaseReport(user.tenantId, startDate, endDate);
    return {
      success: true,
      message: 'Purchase procurement report compiled',
      data,
    };
  }

  @Get('inventory-value')
  @ApiOperation({ summary: 'Generate inventory catalog valuation cost report' })
  async getInventoryValueReport(@CurrentUser() user: ICurrentUser) {
    const data = await this.reportsService.getInventoryValueReport(user.tenantId);
    return {
      success: true,
      message: 'Inventory catalog valuation cost compiled',
      data,
    };
  }

  @Get('gst')
  @ApiOperation({ summary: 'Generate GST Inward/Outward summary liability report' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getGstReport(
    @CurrentUser() user: ICurrentUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const data = await this.reportsService.getGstReport(user.tenantId, startDate, endDate);
    return {
      success: true,
      message: 'GST outward/inward report compiled',
      data,
    };
  }

  @Get('profit-loss')
  @ApiOperation({ summary: 'Generate financial profit and loss (P&L) ledger report' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getProfitLoss(
    @CurrentUser() user: ICurrentUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const data = await this.reportsService.getProfitLoss(user.tenantId, startDate, endDate);
    return {
      success: true,
      message: 'Profit & Loss ledger report compiled',
      data,
    };
  }

  @Get('audit')
  @ApiOperation({ summary: 'Generate audit trail / log report' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getAuditReport(
    @CurrentUser() user: ICurrentUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const data = await this.reportsService.getAuditReport(user.tenantId, startDate, endDate);
    return {
      success: true,
      message: 'Audit trail report compiled',
      data,
    };
  }
}
