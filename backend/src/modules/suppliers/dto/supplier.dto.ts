import { IsEmail, IsNotEmpty, IsOptional, IsString, Length, IsArray, ValidateNested, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class SupplierContactDto {
  @ApiProperty({ example: 'Alice Cooper' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'alice@reseller.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+919999111122', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'Sales Director', required: false })
  @IsString()
  @IsOptional()
  designation?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

class SupplierAddressDto {
  @ApiProperty({ example: 'BILLING' })
  @IsString()
  @IsNotEmpty()
  addressType!: string;

  @ApiProperty({ example: '789 Industry Area' })
  @IsString()
  @IsNotEmpty()
  addressLine1!: string;

  @ApiProperty({ example: 'Sector 5', required: false })
  @IsString()
  @IsOptional()
  addressLine2?: string;

  @ApiProperty({ example: 'Mumbai' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: 'Maharashtra' })
  @IsString()
  @IsNotEmpty()
  state!: string;

  @ApiProperty({ example: '400001' })
  @IsString()
  @IsNotEmpty()
  postalCode!: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @IsNotEmpty()
  country!: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export class CreateSupplierDto {
  @ApiProperty({ example: 'COMPANY' })
  @IsString()
  @IsNotEmpty()
  supplierType!: string;

  @ApiProperty({ example: 'Zenith Logistics Services' })
  @IsString()
  @IsNotEmpty()
  businessName!: string;

  @ApiProperty({ example: 'Zenith Logistics' })
  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @ApiProperty({ example: '27AAAAA0000A1Z5', required: false })
  @IsString()
  @IsOptional()
  gstin?: string;

  @ApiProperty({ example: 'ABCDE1234F', required: false })
  @IsString()
  @IsOptional()
  pan?: string;

  @ApiProperty({ example: 'info@zenithlogistics.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+912223334444', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'https://zenithlogistics.com', required: false })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiProperty({ example: 'Net 30 Days', required: false })
  @IsString()
  @IsOptional()
  paymentTerms?: string;

  @ApiProperty({ type: [SupplierContactDto], required: false })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SupplierContactDto)
  contacts?: SupplierContactDto[];

  @ApiProperty({ type: [SupplierAddressDto], required: false })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SupplierAddressDto)
  addresses?: SupplierAddressDto[];
}

export class UpdateSupplierDto {
  @ApiProperty({ example: 'Zenith Logistics Services', required: false })
  @IsString()
  @IsOptional()
  businessName?: string;

  @ApiProperty({ example: 'Zenith Logistics', required: false })
  @IsString()
  @IsOptional()
  displayName?: string;

  @ApiProperty({ example: 'info@zenithlogistics.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+912223334444', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'https://zenithlogistics.com', required: false })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiProperty({ example: 'Net 45 Days', required: false })
  @IsString()
  @IsOptional()
  paymentTerms?: string;

  @ApiProperty({ example: 'INACTIVE', required: false })
  @IsString()
  @IsOptional()
  status?: string;
}
