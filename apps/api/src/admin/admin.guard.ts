import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthUser } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';

/**
 * Admin endpoints: the caller must be signed in (Authorization: Bearer <token>)
 * as the admin account set by ADMIN_EMAIL in .env.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Please sign in');
    let user: AuthUser;
    try {
      user = await this.jwt.verifyAsync<AuthUser>(token);
    } catch {
      throw new UnauthorizedException('Your session has expired. Please sign in again');
    }
    if (!this.auth.isAdmin(user.email)) throw new ForbiddenException('This account does not have admin access');
    req.user = user;
    return true;
  }
}
