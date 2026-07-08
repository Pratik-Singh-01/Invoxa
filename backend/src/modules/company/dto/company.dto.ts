import { IsBoolean, IsDateString, IsEmail, IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCompanyDto {
  @ApiProperty({ example: 'Acme Corp Inc.', required: false })
  @IsString()
  @IsOptional()
  businessName?: string;

  @ApiProperty({ example: 'Acme Trade', required: false })
  @IsString()
  @IsOptional()
  displayName?: string;

  @ApiProperty({ example: 'office@acme.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '+919999999999', required: false })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ example: 'https://acme.com', required: false })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiProperty({ example: 'ABCDE1234F', required: false })
  @IsString()
  @IsOptional()
  pan?: string;

  @ApiProperty({ example: '27AAAAA0000A1Z5', required: false })
  @IsString()
  @IsOptional()
  gstin?: string;

  @ApiProperty({ example: 'L12345MH2026PTC123456', required: false })
  @IsString()
  @IsOptional()
  cin?: string;

  @ApiProperty({ example: '123 Main St, Mumbai', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: '/uploads/stamps/signature.png', required: false })
  @IsString()
  @IsOptional()
  signatureUrl?: string;
}

export class CreateBankAccountDto {
  @ApiProperty({ example: 'HDFC Bank Ltd' })
  @IsString()
  @IsNotEmpty()
  bankName!: string;

  @ApiProperty({ example: 'Acme Corporation' })
  @IsString()
  @IsNotEmpty()
  accountName!: string;

  @ApiProperty({ example: '50200012345678' })
  @IsString()
  @IsNotEmpty()
  accountNumber!: string;

  @ApiProperty({ example: 'HDFC0000123' })
  @IsString()
  @Length(11, 11, { message: 'IFSC Code must be exactly 11 characters' })
  ifscCode!: string;

  @ApiProperty({ example: 'Koramangala Branch', required: false })
  @IsString()
  @IsOptional()
  branchName?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export class UpdateBankAccountDto {
  @ApiProperty({ example: 'HDFC Bank Ltd', required: false })
  @IsString()
  @IsOptional()
  bankName?: string;

  @ApiProperty({ example: 'Acme Corporation', required: false })
  @IsString()
  @IsOptional()
  accountName?: string;

  @ApiProperty({ example: '50200012345678', required: false })
  @IsString()
  @IsOptional()
  accountNumber?: string;

  @ApiProperty({ example: 'HDFC0000123', required: false })
  @IsString()
  @IsOptional()
  ifscCode?: string;

  @ApiProperty({ example: 'Koramangala Branch', required: false })
  @IsString()
  @IsOptional()
  branchName?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export class UpdateSettingsDto {
  @ApiProperty({ example: 'INR', required: false })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({ example: 'INV', required: false })
  @IsString()
  @IsOptional()
  invoicePrefix?: string;

  @ApiProperty({ example: 'PO', required: false })
  @IsString()
  @IsOptional()
  purchaseOrderPrefix?: string;

  @ApiProperty({ example: 'QT', required: false })
  @IsString()
  @IsOptional()
  quotationPrefix?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isOnboarded?: boolean;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  startingNumber?: number;

  @ApiProperty({ example: 'Thank you for your business!', required: false })
  @IsString()
  @IsOptional()
  footer?: string;

  @ApiProperty({ example: 'Payment within 30 days', required: false })
  @IsString()
  @IsOptional()
  termsAndConditions?: string;

  @ApiProperty({ example: 18.0, required: false })
  @IsOptional()
  taxPercentage?: number;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  showLogo?: boolean;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  showSignature?: boolean;

  @ApiProperty({ example: 'dd/MM/yyyy', required: false })
  @IsString()
  @IsOptional()
  dateFormat?: string;

  @ApiProperty({ example: 'Asia/Kolkata', required: false })
  @IsString()
  @IsOptional()
  timezone?: string;

  @ApiProperty({ example: 2, required: false })
  @IsOptional()
  decimalPrecision?: number;

  @ApiProperty({ example: 'AIzaSy...', required: false })
  @IsString()
  @IsOptional()
  geminiApiKey?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  enableAi?: boolean;
}

export class CreateFinancialYearDto {
  @ApiProperty({ example: 'FY 2026-27' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: '2026-04-01' })
  @IsDateString()
  @IsNotEmpty()
  startDate!: string;

  @ApiProperty({ example: '2027-03-31' })
  @IsDateString()
  @IsNotEmpty()
  endDate!: string;
}

export class UpdateBrandingDto {
  @ApiProperty({ example: '#0f172a', required: false })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Primary color must be a valid 6-character hex color' })
  primaryColor?: string;

  @ApiProperty({ example: '#64748b', required: false })
  @IsString()
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'Secondary color must be a valid 6-character hex color' })
  secondaryColor?: string;

  @ApiProperty({ example: 'Build for tomorrow', required: false })
  @IsString()
  @IsOptional()
  companyMotto?: string;

  @ApiProperty({ example: '/favicon.ico', required: false })
  @IsString()
  @IsOptional()
  faviconUrl?: string;

  @ApiProperty({ example: '/uploads/logo.png', required: false })
  @IsString()
  @IsOptional()
  logoUrl?: string;

  @ApiProperty({ example: '/uploads/stamp.png', required: false })
  @IsString()
  @IsOptional()
  stampUrl?: string;

  @ApiProperty({ example: 'LIGHT', required: false })
  @IsString()
  @IsOptional()
  theme?: string;
}
