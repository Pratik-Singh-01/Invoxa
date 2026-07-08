import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { QuotationsService } from './quotations.service';
import { CreateQuotationDto, UpdateQuotationDto } from './dto/quotation.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Quotations')
@Controller('quotations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class QuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all company quotations' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  async listQuotations(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const data = await this.quotationsService.listQuotations(user.tenantId, search, status);
    return {
      success: true,
      message: 'Quotations list retrieved successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve specific quotation details by ID' })
  async getQuotation(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.quotationsService.getQuotation(user.tenantId, id);
    return {
      success: true,
      message: 'Quotation details retrieved successfully',
      data,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new quotation document' })
  async createQuotation(@CurrentUser() user: ICurrentUser, @Body() dto: CreateQuotationDto) {
    const data = await this.quotationsService.createQuotation(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Quotation created successfully in DRAFT status',
      data,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update quotation metadata' })
  async updateQuotation(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateQuotationDto,
  ) {
    const data = await this.quotationsService.updateQuotation(user.tenantId, id, dto, user.id);
    return {
      success: true,
      message: 'Quotation updated successfully',
      data,
    };
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve quotation (sets state to ACCEPTED)' })
  async approveQuotation(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.quotationsService.approveQuotation(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Quotation approved successfully',
      data,
    };
  }

  @Post(':id/convert-invoice')
  @ApiOperation({ summary: 'Convert quotation to Invoice' })
  async convertToInvoice(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.quotationsService.convertToInvoice(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Quotation converted to Invoice successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete / Archive a quotation' })
  async archiveQuotation(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.quotationsService.archiveQuotation(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Quotation archived successfully',
      data: null,
    };
  }
}
