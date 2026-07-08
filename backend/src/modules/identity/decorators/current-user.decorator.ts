import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
export interface ICurrentUser {
  id: string;
  email: string;
  tenantId: string;
  companyId: string;
  role: string;
}
