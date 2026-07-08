import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve high-level overview metrics for the business dashboard' })
  async getOverview(@CurrentUser() user: ICurrentUser) {
    const data = await this.dashboardService.getOverviewStats(user.tenantId);
    return {
      success: true,
      message: 'Dashboard stats loaded successfully',
      data,
    };
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Retrieve monthly revenue and expense trends' })
  async getRevenueTrend(@CurrentUser() user: ICurrentUser) {
    const data = await this.dashboardService.getRevenueTrend(user.tenantId);
    return {
      success: true,
      message: 'Revenue trends loaded successfully',
      data,
    };
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Retrieve list of recent customer invoices' })
  async getRecentInvoices(@CurrentUser() user: ICurrentUser) {
    const data = await this.dashboardService.getRecentInvoices(user.tenantId);
    return {
      success: true,
      message: 'Recent invoices loaded successfully',
      data,
    };
  }

  @Get('tasks')
  @ApiOperation({ summary: 'Retrieve pending tasks and approvals list' })
  async getRecentTasks(@CurrentUser() user: ICurrentUser) {
    const data = await this.dashboardService.getRecentTasks(user.tenantId);
    return {
      success: true,
      message: 'Recent tasks loaded successfully',
      data,
    };
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Retrieve aggregated metrics and timeframe trends' })
  async getAnalytics(
    @CurrentUser() user: ICurrentUser,
    @Query('metric') metric: string,
    @Query('timeframe') timeframe: string,
  ) {
    const data = await this.dashboardService.getAnalyticsTrend(user.tenantId, metric || 'revenue', timeframe || 'monthly');
    return {
      success: true,
      message: 'Analytics loaded successfully',
      data,
    };
  }

  @Get('recent-activity')
  @ApiOperation({ summary: 'Retrieve timeline of corporate operations activity' })
  async getRecentActivity(@CurrentUser() user: ICurrentUser) {
    const data = await this.dashboardService.getRecentActivity(user.tenantId);
    return {
      success: true,
      message: 'Recent activity loaded successfully',
      data,
    };
  }
}
