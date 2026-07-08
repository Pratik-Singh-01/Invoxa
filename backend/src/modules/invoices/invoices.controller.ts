import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto, CreatePaymentDto, UpdateInvoiceDto, SendInvoiceEmailDto } from './dto/invoice.dto';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';

@ApiTags('Invoices')
@Controller('invoices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get()
  @ApiOperation({ summary: 'List all company invoices' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  async listInvoices(
    @CurrentUser() user: ICurrentUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    const data = await this.invoicesService.listInvoices(user.tenantId, search, status);
    return {
      success: true,
      message: 'Invoices catalog retrieved successfully',
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve specific invoice details by ID' })
  async getInvoice(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.invoicesService.getInvoice(user.tenantId, id);
    return {
      success: true,
      message: 'Invoice record retrieved successfully',
      data,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new invoice and deduct catalog inventory stock' })
  async createInvoice(@CurrentUser() user: ICurrentUser, @Body() dto: CreateInvoiceDto) {
    const data = await this.invoicesService.createInvoice(user.tenantId, dto, user.id);
    return {
      success: true,
      message: 'Invoice created successfully in DRAFT status',
      data,
    };
  }

  @Post(':id/payment')
  @ApiOperation({ summary: 'Record payment transaction against outstanding invoice due balance' })
  async recordPayment(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: CreatePaymentDto
  ) {
    const data = await this.invoicesService.recordPayment(user.tenantId, id, dto, user.id);
    return {
      success: true,
      message: 'Payment transaction logged successfully',
      data,
    };
  }

  @Post(':id/einvoice')
  @ApiOperation({ summary: 'Generate IRN and register invoice under e-invoice government portal' })
  async registerEInvoice(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.invoicesService.registerEInvoice(user.tenantId, id);
    return {
      success: true,
      message: 'E-Invoice IRN registered successfully',
      data,
    };
  }

  @Post(':id/send')
  @ApiOperation({ summary: 'Send invoice PDF via email and record in history' })
  async sendInvoiceEmail(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: SendInvoiceEmailDto,
  ) {
    const data = await this.invoicesService.sendInvoiceEmail(
      user.tenantId,
      id,
      dto.recipient,
      dto.subject,
      dto.message,
    );
    return {
      success: true,
      message: 'Invoice email queued/sent successfully',
      data,
    };
  }

  @Get(':id/email-history')
  @ApiOperation({ summary: 'Get history of sent emails for an invoice' })
  async getEmailHistory(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    const data = await this.invoicesService.getEmailHistory(user.tenantId, id);
    return {
      success: true,
      message: 'Email history retrieved successfully',
      data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Void / Cancel invoice (requires outstanding amount due to be full)' })
  async voidInvoice(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.invoicesService.voidInvoice(user.tenantId, id, user.id);
    return {
      success: true,
      message: 'Invoice voided successfully',
      data: null,
    };
  }
}
