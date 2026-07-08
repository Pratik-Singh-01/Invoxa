import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../../database/prisma.service';
import { PERMISSIONS_KEY, RequiredPermission } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<RequiredPermission>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermission) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Owner has all permissions by default
    if (user.role === 'OWNER') {
      return true;
    }

    // Check if user has roles that map to the required permission
    const count = await this.prisma.rolePermissionMap.count({
      where: {
        tenantId: user.tenantId,
        permission: {
          module: requiredPermission.module,
          action: requiredPermission.action,
        },
        role: {
          users: {
            some: {
              userId: user.id,
            },
          },
        },
      },
    });

    if (count === 0) {
      throw new ForbiddenException(
        `Insufficient privileges: Requires ${requiredPermission.module}:${requiredPermission.action} permission`,
      );
    }

    return true;
  }
}
