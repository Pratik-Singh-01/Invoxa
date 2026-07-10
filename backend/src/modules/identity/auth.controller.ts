import { Controller, Post, Body, Req, Res, Get, UseGuards, Delete, Param, Patch } from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { DemoProvisioningService } from './services/demo-provisioning.service';
import { RegisterDto, LoginDto, ChangePasswordDto, UpdateProfileDto } from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser, ICurrentUser } from './decorators/current-user.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly demoProvisioningService: DemoProvisioningService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new company and owner administrator account' })
  @ApiResponse({ status: 201, description: 'Company and user successfully created' })
  @ApiResponse({ status: 409, description: 'Email or GSTIN already exists' })
  async register(@Body() dto: RegisterDto) {
    const data = await this.authService.register(dto);
    return {
      success: true,
      message: 'Registration completed successfully',
      data,
    };
  }

  @Post('login')
  @ApiOperation({ summary: 'Authenticate user credentials and start an active session' })
  @ApiResponse({ status: 200, description: 'Successfully authenticated, returns JWTs' })
  @ApiResponse({ status: 401, description: 'Invalid email or password credentials' })
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];
    const data = await this.authService.login(dto, ipAddress, userAgent);
    return {
      success: true,
      message: 'Login successful',
      data,
    };
  }

  @Post('demo-login')
  @ApiOperation({ summary: 'Authenticate demo credentials and populate large demo database' })
  @ApiResponse({ status: 200, description: 'Successfully authenticated' })
  async demoLogin(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];

    // Parse cookies manually as cookie-parser isn't registered globally
    const cookies: Record<string, string> = {};
    const cookieHeader = req.headers.cookie;
    if (cookieHeader) {
      cookieHeader.split(';').forEach((cookie) => {
        const parts = cookie.split('=');
        const name = parts.shift()?.trim();
        const val = parts.join('=')?.trim();
        if (name) {
          cookies[name] = decodeURIComponent(val);
        }
      });
    }

    const demoSessionId = cookies['invoxa_demo_session'];
    let data = null;

    if (demoSessionId) {
      data = await this.demoProvisioningService.getExistingDemoSession(
        demoSessionId,
        ipAddress,
        userAgent,
      );
    }

    if (!data) {
      data = await this.demoProvisioningService.provisionNewDemo(ipAddress, userAgent);
      // Set HTTP-only cookie with a 2 hour expiry time
      res.cookie('invoxa_demo_session', data.user.tenantId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 2 * 60 * 60 * 1000, // 2 hours
      });
    }

    return {
      success: true,
      message: 'Demo login successful',
      data,
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Revoke active session and invalidate access token' })
  @ApiResponse({ status: 200, description: 'Successfully logged out' })
  async logout(@Req() req: Request) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];
    if (token) {
      await this.authService.logout(token);
    }
    return {
      success: true,
      message: 'Logged out successfully',
      data: null,
    };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Rotate expired JWT access tokens using valid refresh tokens' })
  @ApiResponse({ status: 200, description: 'Access token successfully rotated' })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refresh(@Body('refreshToken') refreshToken: string) {
    const data = await this.authService.refresh(refreshToken);
    return {
      success: true,
      message: 'Tokens refreshed successfully',
      data,
    };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Retrieve profile details of the authenticated user' })
  @ApiResponse({ status: 200, description: 'User profile data loaded successfully' })
  async getProfile(@CurrentUser() user: ICurrentUser) {
    const data = await this.authService.getProfile(user.id);
    return {
      success: true,
      message: 'Profile retrieved successfully',
      data,
    };
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update profile details for the authenticated user' })
  @ApiResponse({ status: 200, description: 'Profile details successfully updated' })
  async updateProfile(@CurrentUser() user: ICurrentUser, @Body() dto: UpdateProfileDto) {
    const data = await this.authService.updateProfile(user.id, dto);
    return {
      success: true,
      message: 'Profile updated successfully',
      data,
    };
  }

  @Patch('tour-completed')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Mark onboarding tour as completed' })
  async setTourCompleted(@CurrentUser() user: ICurrentUser) {
    await this.authService.setTourCompleted(user.id);
    return {
      success: true,
      message: 'Tour progress saved successfully',
      data: null,
    };
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update password credentials of the authenticated user' })
  @ApiResponse({ status: 200, description: 'User password successfully changed' })
  @ApiResponse({ status: 401, description: 'Current password credential check failed' })
  async changePassword(@CurrentUser() user: ICurrentUser, @Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(user.id, dto);
    return {
      success: true,
      message: 'Password changed successfully',
      data: null,
    };
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all active sessions and devices for the authenticated user' })
  @ApiResponse({ status: 200, description: 'Sessions list loaded successfully' })
  async getSessions(@CurrentUser() user: ICurrentUser) {
    const data = await this.authService.getSessions(user.id);
    return {
      success: true,
      message: 'Active sessions retrieved successfully',
      data,
    };
  }

  @Delete('sessions/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Force close and revoke a specific user session' })
  @ApiResponse({ status: 200, description: 'Session successfully revoked' })
  @ApiResponse({ status: 404, description: 'Session does not exist or unauthorized' })
  async revokeSession(@CurrentUser() user: ICurrentUser, @Param('id') sessionId: string) {
    await this.authService.revokeSession(user.id, sessionId);
    return {
      success: true,
      message: 'Session revoked successfully',
      data: null,
    };
  }

  @Post('verify-email')
  @ApiOperation({ summary: 'Validate verification email tokens' })
  async verifyEmail(@Body('token') token: string) {
    return {
      success: true,
      message: 'Email verification endpoint placeholder (Simulated Success)',
      data: { token },
    };
  }

  @Post('resend-verification')
  @ApiOperation({ summary: 'Request a new email verification token delivery' })
  async resendVerification(@Body('email') email: string) {
    return {
      success: true,
      message: 'Resend verification link endpoint placeholder (Simulated Success)',
      data: { email },
    };
  }

  @Get('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all users in the company' })
  async listUsers(@CurrentUser() user: ICurrentUser) {
    const data = await this.authService.listUsers(user.tenantId);
    return { success: true, data };
  }

  @Post('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a new user' })
  async createUser(@CurrentUser() user: ICurrentUser, @Body() body: any) {
    const data = await this.authService.createUser(user.tenantId, user.companyId, body);
    return { success: true, message: 'User created successfully', data };
  }

  @Patch('users/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update an existing user' })
  async updateUser(@CurrentUser() user: ICurrentUser, @Param('id') id: string, @Body() body: any) {
    const data = await this.authService.updateUser(user.tenantId, id, body);
    return { success: true, message: 'User updated successfully', data };
  }

  @Delete('users/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Soft delete a user' })
  async deleteUser(@CurrentUser() user: ICurrentUser, @Param('id') id: string) {
    await this.authService.deleteUser(user.tenantId, id);
    return { success: true, message: 'User deleted successfully' };
  }
}
