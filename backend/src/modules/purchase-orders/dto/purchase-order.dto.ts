import { IsNotEmpty, IsNumber, IsOptional, IsString, IsArray, ValidateNested, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePurchaseOrderItemDto {
  @ApiProperty({ example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Product ID' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ example: 10, description: 'Quantity requested' })
  @IsNumber()
  @Min(0.001)
  quantity!: number;

  @ApiProperty({ example: 35000, description: 'Purchase unit price cost' })
  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @ApiProperty({ example: 18, required: false })
  @IsNumber()
  @IsOptional()
  taxRate?: number;
}

export class CreatePurchaseOrderDto {
  @ApiProperty({ example: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Supplier ID' })
  @IsString()
  @IsNotEmpty()
  supplierId!: string;

  @ApiProperty({ example: '2026-07-05', description: 'Purchase order date' })
  @IsString()
  @IsNotEmpty()
  date!: string;

  @ApiProperty({ example: '2026-07-20', description: 'Expected delivery date' })
  @IsString()
  @IsNotEmpty()
  deliveryDate!: string;

  @ApiProperty({ type: [CreatePurchaseOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseOrderItemDto)
  items!: CreatePurchaseOrderItemDto[];
}

export class UpdatePurchaseOrderDto {
  @ApiProperty({ example: 'APPROVED', required: false, description: 'Status: DRAFT, SENT, APPROVED, RECEIVED, CANCELLED' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiProperty({ example: '2026-07-25', required: false })
  @IsString()
  @IsOptional()
  deliveryDate?: string;
}
