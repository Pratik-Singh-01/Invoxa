import { 
  Controller, 
  Get, 
  Patch, 
  Post, 
  Delete, 
  Body, 
  UseGuards, 
  Param, 
  UseInterceptors, 
  UploadedFile,
  BadRequestException
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from '../identity/decorators/current-user.decorator';
import { 
  UpdateCompanyDto, 
  CreateBankAccountDto, 
  UpdateBankAccountDto, 
  UpdateSettingsDto, 
  UpdateBrandingDto, 
  CreateFinancialYearDto 
} from './dto/company.dto';

@ApiTags('Company')
@Controller('company')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve the profile details of the current tenant company' })
  async getCompany(@CurrentUser() user: ICurrentUser) {
    const data = await this.companyService.getCompany(user.tenantId);
    return {
      success: true,
      message: 'Company profile loaded successfully',
      data,
    };
  }

  @Patch()
  @ApiOperation({ summary: 'Update profile details of the current company' })
  async updateCompany(@CurrentUser() user: ICurrentUser, @Body() dto: UpdateCompanyDto) {
    const data = await this.companyService.updateCompany(user.tenantId, dto);
    return {
      success: true,
      message: 'Company details updated successfully',
      data,
    };
  }

  @Post('branding')
  @ApiOperation({ summary: 'Update company branding configuration' })
  async updateBranding(@CurrentUser() user: ICurrentUser, @Body() dto: UpdateBrandingDto) {
    const data = await this.companyService.updateBranding(user.tenantId, dto);
    return {
      success: true,
      message: 'Branding details updated successfully',
      data,
    };
  }

  @Post('logo')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload and set company logo image file' })
  async uploadLogo(@CurrentUser() user: ICurrentUser, @UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only PNG, JPG, JPEG, and SVG are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File is too large. Maximum size is 5MB.');
    }

    const fs = require('fs');
    const path = require('path');
    const uploadsDir = path.resolve(__dirname, '..', '..', '..', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const ext = path.extname(file.originalname) || '.png';
    const filename = `logo-${user.tenantId}${ext}`;
    const fullPath = path.join(uploadsDir, filename);
    fs.writeFileSync(fullPath, file.buffer);

    const filePath = `/uploads/${filename}`;
    const data = await this.companyService.saveLogoPath(user.tenantId, filePath);
    return {
      success: true,
      message: 'Company logo uploaded successfully',
      data,
    };
  }

  @Post('stamp')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload and set company stamp signature image file' })
  async uploadStamp(@CurrentUser() user: ICurrentUser, @UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only PNG, JPG, and JPEG are allowed for stamps.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File is too large. Maximum size is 5MB.');
    }

    const fs = require('fs');
    const path = require('path');
    const uploadsDir = path.resolve(__dirname, '..', '..', '..', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const ext = path.extname(file.originalname) || '.png';
    const filename = `stamp-${user.tenantId}${ext}`;
    const fullPath = path.join(uploadsDir, filename);
    fs.writeFileSync(fullPath, file.buffer);

    const filePath = `/uploads/${filename}`;
    const data = await this.companyService.saveStampPath(user.tenantId, filePath);
    return {
      success: true,
      message: 'Company stamp uploaded successfully',
      data,
    };
  }

  @Get('bank-accounts')
  @ApiOperation({ summary: 'List all active bank accounts for the current company' })
  async getBankAccounts(@CurrentUser() user: ICurrentUser) {
    const data = await this.companyService.getBankAccounts(user.tenantId);
    return {
      success: true,
      message: 'Bank accounts retrieved successfully',
      data,
    };
  }

  @Post('bank-accounts')
  @ApiOperation({ summary: 'Add a new corporate bank account' })
  async addBankAccount(@CurrentUser() user: ICurrentUser, @Body() dto: CreateBankAccountDto) {
    const data = await this.companyService.addBankAccount(user.tenantId, dto);
    return {
      success: true,
      message: 'Bank account added successfully',
      data,
    };
  }

  @Patch('bank-accounts/:id')
  @ApiOperation({ summary: 'Update corporate bank account details' })
  async updateBankAccount(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateBankAccountDto
  ) {
    const data = await this.companyService.updateBankAccount(user.tenantId, id, dto);
    return {
      success: true,
      message: 'Bank account updated successfully',
      data,
    };
  }

  @Delete('bank-accounts/:id')
  @ApiOperation({ summary: 'Soft delete a corporate bank account' })
  async deleteBankAccount(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.companyService.deleteBankAccount(user.tenantId, id);
    return {
      success: true,
      message: 'Bank account deleted successfully',
      data: null,
    };
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get current company configuration settings' })
  async getSettings(@CurrentUser() user: ICurrentUser) {
    const data = await this.companyService.getSettings(user.tenantId);
    return {
      success: true,
      message: 'Company settings retrieved successfully',
      data,
    };
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Update company configuration settings' })
  async updateSettings(@CurrentUser() user: ICurrentUser, @Body() dto: UpdateSettingsDto) {
    const data = await this.companyService.updateSettings(user.tenantId, dto);
    return {
      success: true,
      message: 'Company settings updated successfully',
      data,
    };
  }

  @Post('financial-year')
  @ApiOperation({ summary: 'Configure a new accounting financial year' })
  async createFinancialYear(@CurrentUser() user: ICurrentUser, @Body() dto: CreateFinancialYearDto) {
    const data = await this.companyService.createFinancialYear(user.tenantId, dto);
    return {
      success: true,
      message: 'Financial year configured successfully',
      data,
    };
  }
}
