import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Suppliers')
@Controller('suppliers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @ApiOperation({ summary: 'List all suppliers with search and status filters' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for name/code' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status (e.g. ACTIVE)' })
  async listSuppliers(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const data = await this.suppliersService.listSuppliers(user.tenantId, search, status);
    return {
      success: true,
      message: 'Suppliers retrieved successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve specific supplier details by ID' })
  async getSupplier(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.suppliersService.getSupplier(user.tenantId, id);
    return {
      success: true,
      message: 'Supplier record retrieved successfully',
      data,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new supplier account' })
  async createSupplier(@CurrentUser() user: ICurrentUser, @Body() dto: CreateSupplierDto) {
    const data = await this.suppliersService.createSupplier(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Supplier created successfully',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update specific supplier details' })
  async updateSupplier(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    const data = await this.suppliersService.updateSupplier(user.tenantId, id, dto, user.id);
    return {
      success: true,
      message: 'Supplier details updated successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete / Archive a supplier account' })
  async archiveSupplier(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.suppliersService.archiveSupplier(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Supplier archived successfully',
      data: null,
    };
  }
}
