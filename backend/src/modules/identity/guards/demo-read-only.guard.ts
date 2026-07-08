import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class DemoReadOnlyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    
    if (user && user.email === 'demo@company.com') {
      const method = request.method;
      if (['POST', 'PATCH', 'DELETE', 'PUT'].includes(method)) {
        const url = request.url;
        // Allow login, logout, and AI chat endpoints
        if (
          url.includes('/auth/login') || 
          url.includes('/auth/logout') || 
          url.includes('/auth/demo-login') || 
          url.includes('/ai/chat')
        ) {
          return true;
        }
        throw new ForbiddenException('Demo accounts are read-only to preserve showcase dataset.');
      }
    }
    
    return true;
  }
}
