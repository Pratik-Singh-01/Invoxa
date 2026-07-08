import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'SKU-LAP-001', description: 'Unique SKU for the product or service' })
  @IsString()
  @IsNotEmpty()
  sku!: string;

  @ApiProperty({ example: 'Latitude Business Laptop' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: '14-inch business laptop with 16GB RAM and 512GB SSD', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'GOODS' }) // GOODS or SERVICE
  @IsString()
  @IsNotEmpty()
  productType!: string;

  @ApiProperty({ example: '84713010', required: false })
  @IsString()
  @IsOptional()
  hsnCode?: string;

  @ApiProperty({ example: 45000, description: 'Default retail selling price amount' })
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiProperty({ example: '8901234567890', required: false })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiProperty({ example: 'EAN13', required: false })
  @IsString()
  @IsOptional()
  barcodeType?: string;
}

export class UpdateProductDto {
  @ApiProperty({ example: 'Latitude Business Laptop', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ example: 'Updated description details', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '84713010', required: false })
  @IsString()
  @IsOptional()
  hsnCode?: string;

  @ApiProperty({ example: 'INACTIVE', required: false })
  @IsString()
  @IsOptional()
  status?: string;
}
