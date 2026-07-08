import { IsEmail, IsNotEmpty, IsNumber, IsOptional, IsString, Length, IsArray, ValidateNested, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class CustomerContactDto {
  @ApiProperty({ example: 'John Smith' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'john.smith@apex.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+919999888877', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'Procurement Manager', required: false })
  @IsString()
  @IsOptional()
  designation?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

class CustomerAddressDto {
  @ApiProperty({ example: 'BILLING' }) // BILLING or SHIPPING
  @IsString()
  @IsNotEmpty()
  addressType!: string;

  @ApiProperty({ example: '123 Tech Park' })
  @IsString()
  @IsNotEmpty()
  addressLine1!: string;

  @ApiProperty({ example: 'Suite 400', required: false })
  @IsString()
  @IsOptional()
  addressLine2?: string;

  @ApiProperty({ example: 'Bangalore' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: 'Karnataka' })
  @IsString()
  @IsNotEmpty()
  state!: string;

  @ApiProperty({ example: '560001' })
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

export class CreateCustomerDto {
  @ApiProperty({ example: 'COMPANY' }) // COMPANY or INDIVIDUAL
  @IsString()
  @IsNotEmpty()
  customerType!: string;

  @ApiProperty({ example: 'Apex Retail Private Limited' })
  @IsString()
  @IsNotEmpty()
  businessName!: string;

  @ApiProperty({ example: 'Apex Retail' })
  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @ApiProperty({ example: '29AAAAA0000A1Z5', required: false })
  @IsString()
  @IsOptional()
  gstin?: string;

  @ApiProperty({ example: 'ABCDE1234F', required: false })
  @IsString()
  @IsOptional()
  pan?: string;

  @ApiProperty({ example: 'billing@apex.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+918888777766', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'https://apexretail.com', required: false })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiProperty({ example: 500000, required: false })
  @IsNumber()
  @IsOptional()
  creditLimit?: number;

  @ApiProperty({ example: 30, required: false })
  @IsNumber()
  @IsOptional()
  creditDays?: number;

  @ApiProperty({ type: [CustomerContactDto], required: false })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CustomerContactDto)
  contacts?: CustomerContactDto[];

  @ApiProperty({ type: [CustomerAddressDto], required: false })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CustomerAddressDto)
  addresses?: CustomerAddressDto[];
}

export class UpdateCustomerDto {
  @ApiProperty({ example: 'Apex Retail Private Limited', required: false })
  @IsString()
  @IsOptional()
  businessName?: string;

  @ApiProperty({ example: 'Apex Retail', required: false })
  @IsString()
  @IsOptional()
  displayName?: string;

  @ApiProperty({ example: 'billing@apex.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+918888777766', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'https://apexretail.com', required: false })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiProperty({ example: 500000, required: false })
  @IsNumber()
  @IsOptional()
  creditLimit?: number;

  @ApiProperty({ example: 30, required: false })
  @IsNumber()
  @IsOptional()
  creditDays?: number;

  @ApiProperty({ example: 'INACTIVE', required: false })
  @IsString()
  @IsOptional()
  status?: string;
}
