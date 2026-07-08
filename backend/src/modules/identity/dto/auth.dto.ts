import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Acme Corporation', description: 'The registered business name of the company' })
  @IsString()
  @IsNotEmpty()
  businessName!: string;

  @ApiProperty({ example: 'Acme Corp', description: 'Display name for the company branding' })
  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @ApiProperty({ example: '27AAAAA0000A1Z5', description: 'Indian GSTIN (optional)', required: false })
  @IsString()
  @IsOptional()
  gstin?: string;

  @ApiProperty({ example: 'ABCDE1234F', description: 'PAN Card number (optional)', required: false })
  @IsString()
  @IsOptional()
  pan?: string;

  @ApiProperty({ example: 'admin@acme.com', description: 'Admin user email address' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: '+919876543210', description: 'Company primary contact phone number' })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiProperty({ example: 'securePassword123', description: 'Admin user password' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password!: string;

  @ApiProperty({ example: 'John Doe', description: 'Full name of the admin user' })
  @IsString()
  @IsNotEmpty()
  fullName!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@acme.com', description: 'User email address' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'securePassword123', description: 'User password' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'securePassword123', description: 'Current user password' })
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @ApiProperty({ example: 'newSecurePassword456', description: 'New user password' })
  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters long' })
  newPassword!: string;
}

export class UpdateProfileDto {
  @ApiProperty({ example: 'John Doe', description: 'Updated user full name', required: false })
  @IsString()
  @IsOptional()
  fullName?: string;
}
