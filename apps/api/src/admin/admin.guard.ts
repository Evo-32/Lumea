import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';

/**
 * Simple shared-key protection for the admin endpoints: send the key in the
 * "x-admin-key" header. Fine for a small team; replace with staff accounts and roles later.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const expected =
      this.config.get<string>('ADMIN_API_KEY') ?? (process.env.NODE_ENV === 'production' ? undefined : 'change-me-admin-key');
    if (!expected) throw new ForbiddenException('Admin access is not configured (set ADMIN_API_KEY)');
    const given = ctx.switchToHttp().getRequest<Request>().header('x-admin-key') ?? '';
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ForbiddenException('Wrong admin key');
    return true;
  }
}
