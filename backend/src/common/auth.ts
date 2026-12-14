import {
  Body, CanActivate, Controller, ExecutionContext, Get, HttpException,
  Injectable, Post, Res, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'orbit_session';
const TTL = 7 * 86400_000;
const PUBLIC = [/^\/api\/auth\//, /^\/api\/health$/, /^\/api\/social\/(callback|webhook)$/, /^\/api\/storage\//];

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function signSession(secret: string, expires: number): string {
  return `${expires}.${createHmac('sha256', secret).update(String(expires)).digest('hex')}`;
}

export function validSession(secret: string, token: string, now = Date.now()): boolean {
  const expires = Number(token.split('.')[0]);
  return expires > now && same(token, signSession(secret, expires));
}

/** Auth is ON only when ADMIN_PASSWORD is set. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!password) return true;
    const req = ctx.switchToHttp().getRequest();
    const path = String(req.originalUrl || req.url).split('?')[0];
    if (PUBLIC.some((p) => p.test(path))) return true;
    const token = String(req.headers.cookie || '').match(new RegExp(`${COOKIE}=([^;]+)`))?.[1] || '';
    const secret = this.config.get<string>('AUTH_SECRET') || password;
    if (!validSession(secret, token)) throw new UnauthorizedException('Please log in');
    return true;
  }
}

@Controller('auth')
export class AuthController {
  private fails: number[] = [];

  constructor(private readonly config: ConfigService) {}

  @Post('login')
  login(
    @Body() body: { username?: string; password?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!password) return { ok: true, authEnabled: false };
    this.fails = this.fails.filter((t) => Date.now() - t < 600_000);
    if (this.fails.length >= 10) throw new HttpException('Too many attempts. Wait 10 minutes.', 429);
    const user = this.config.get<string>('ADMIN_USERNAME') || 'admin@amaize.in';
    if (!same(String(body?.username || ''), user) || !same(String(body?.password || ''), password)) {
      this.fails.push(Date.now());
      throw new UnauthorizedException('Wrong username or password');
    }
    const secret = this.config.get<string>('AUTH_SECRET') || password;
    res.cookie(COOKIE, signSession(secret, Date.now() + TTL), {
      httpOnly: true, sameSite: 'lax', maxAge: TTL,
      secure: this.config.get<string>('NODE_ENV') === 'production',
    });
    return { ok: true, authEnabled: true };
  }

  @Get('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE);
    return { ok: true };
  }
}
