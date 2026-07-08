import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import { ApiResponse } from './modules/identity/types/shared';

@ApiTags('Platform')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @ApiOkResponse({ description: 'Returns API health status information' })
  getHealth(): ApiResponse {
    return {
      success: true,
      message: 'Invoxa Core Services running normally',
      data: this.appService.getHealthStatus(),
    };
  }
}
