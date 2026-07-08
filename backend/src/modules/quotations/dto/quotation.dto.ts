import { IsNotEmpty, IsNumber, IsOptional, IsString, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateQuotationItemDto {
  @ApiProperty({ example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Product/Service ID' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ example: 2, description: 'Quantity requested' })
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

export class CreateQuotationDto {
  @ApiProperty({ example: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Customer ID' })
  @IsString()
  @IsNotEmpty()
  customerId!: string;

  @ApiProperty({ example: '2026-07-05', description: 'Quotation Issuance Date' })
  @IsString()
  @IsNotEmpty()
  date!: string;

  @ApiProperty({ example: '2026-08-05', description: 'Expiry Expiration Date' })
  @IsString()
  @IsNotEmpty()
  expiryDate!: string;

  @ApiProperty({ type: [CreateQuotationItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateQuotationItemDto)
  items!: CreateQuotationItemDto[];
}

export class UpdateQuotationDto {
  @ApiProperty({ example: 'SENT', required: false, description: 'Status: DRAFT, SENT, ACCEPTED, REJECTED, EXPIRED' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiProperty({ example: '2026-08-15', required: false })
  @IsString()
  @IsOptional()
  expiryDate?: string;
}
