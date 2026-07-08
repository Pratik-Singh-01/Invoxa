import { IsNotEmpty, IsNumber, IsOptional, IsString, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateInvoiceItemDto {
  @ApiProperty({ example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Product/Service ID' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ example: 2, description: 'Quantity purchased' })
  @IsNumber()
  @Min(0.001)
  quantity!: number;

  @ApiProperty({ example: 45000, description: 'Unit selling price' })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiProperty({ example: 18, required: false, description: 'GST Tax Percentage rate' })
  @IsNumber()
  @IsOptional()
  taxRate?: number;
}

export class CreateInvoiceDto {
  @ApiProperty({ example: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Customer ID' })
  @IsString()
  @IsNotEmpty()
  customerId!: string;

  @ApiProperty({ example: '2026-07-05', description: 'Invoice date' })
  @IsString()
  @IsNotEmpty()
  date!: string;

  @ApiProperty({ example: '2026-08-05', description: 'Payment due date' })
  @IsString()
  @IsNotEmpty()
  dueDate!: string;

  @ApiProperty({ type: [CreateInvoiceItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items!: CreateInvoiceItemDto[];
}

export class CreatePaymentDto {
  @ApiProperty({ example: 10000, description: 'Payment transaction amount' })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiProperty({ example: 'BANK_TRANSFER', description: 'Payment mode: CASH, BANK_TRANSFER, UPI, CHEQUE' })
  @IsString()
  @IsNotEmpty()
  paymentMode!: string;

  @ApiProperty({ example: 'TXN12345678', required: false, description: 'Bank transaction trace reference number' })
  @IsString()
  @IsOptional()
  referenceNumber?: string;
}

export class UpdateInvoiceDto {
  @ApiProperty({ example: 'SENT', required: false })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiProperty({ example: '2026-08-15', required: false })
  @IsString()
  @IsOptional()
  dueDate?: string;
}

export class SendInvoiceEmailDto {
  @ApiProperty({ example: 'client@example.com' })
  @IsString()
  @IsNotEmpty()
  recipient!: string;

  @ApiProperty({ example: 'Invoice INV-2026-0001' })
  @IsString()
  @IsNotEmpty()
  subject!: string;

  @ApiProperty({ example: 'Hello, please find your invoice attached...' })
  @IsString()
  @IsNotEmpty()
  message!: string;
}
