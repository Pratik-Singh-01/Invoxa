import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOpeningStockDto {
  @ApiProperty({ example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Product ID' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ example: 100, description: 'Initial stock quantity' })
  @IsNumber()
  @Min(0, { message: 'Opening stock quantity must be non-negative' })
  quantity!: number;
}

export class CreateStockAdjustmentDto {
  @ApiProperty({ example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', description: 'Product ID' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ example: 'ADD', description: 'Adjustment type: ADD, SUBTRACT, SET' })
  @IsString()
  @IsNotEmpty()
  adjustmentType!: string;

  @ApiProperty({ example: 10, description: 'Quantity to adjust' })
  @IsNumber()
  @Min(0, { message: 'Adjustment quantity must be non-negative' })
  quantity!: number;

  @ApiProperty({ example: 'Damaged item replacement', required: false })
  @IsString()
  @IsOptional()
  reason?: string;
}
