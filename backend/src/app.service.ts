import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealthStatus() {
    return {
      status: 'UP',
      timestamp: new Date().toISOString(),
      service: 'invoxa-core-api',
      version: '1.0.0',
    };
  }
}
