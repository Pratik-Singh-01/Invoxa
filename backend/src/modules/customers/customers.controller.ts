import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customer.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Customers')
@Controller('customers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOperation({ summary: 'List all customers with optional search and status filters' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for name/code' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status (e.g. ACTIVE)' })
  async listCustomers(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const data = await this.customersService.listCustomers(user.tenantId, search, status);
    return {
      success: true,
      message: 'Customers retrieved successfully',
      data,
    };
  }

  @Get('export')
  @ApiOperation({ summary: 'Export all company customer master data' })
  async exportCustomers(@CurrentUser() user: ICurrentUser) {
    const data = await this.customersService.exportCustomers(user.tenantId);
    return {
      success: true,
      message: 'Customers database exported successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve specific customer details by ID' })
  async getCustomer(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.customersService.getCustomer(user.tenantId, id);
    return {
      success: true,
      message: 'Customer record retrieved successfully',
      data,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new customer account' })
  async createCustomer(@CurrentUser() user: ICurrentUser, @Body() dto: CreateCustomerDto) {
    const data = await this.customersService.createCustomer(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Customer created successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update specific customer details' })
  async updateCustomer(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    const data = await this.customersService.updateCustomer(user.tenantId, id, dto, user.id);
    return {
      success: true,
      message: 'Customer details updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete / Archive a customer account' })
  async archiveCustomer(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.customersService.archiveCustomer(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Customer archived successfully',
      data: null,
    };
  }

  @Post('import')
  @ApiOperation({ summary: 'Import customer records in batch' })
  async importCustomers(@CurrentUser() user: ICurrentUser, @Body('customers') list: CreateCustomerDto[]) {
    const data = await this.customersService.importCustomers(user.tenantId, list, user.id);
    return {
      success: true,
      message: 'Batch import completed successfully',
      data,
    };
  }
}
