import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PostStatus, Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { parseWithZod } from '../common/zod-validation';
import { PrismaService } from '../database/prisma.service';
import { SocialPublisher } from './social-publisher.interface';

const ConnectSchema = z.object({
  companyId: z.string().min(1, 'companyId is required'),
  platform: z.enum(['youtube', 'instagram', 'linkedin', 'facebook']),
  redirectUrl: z.string().url().optional(),
});

@Controller('social')
export class SocialController {
  constructor(
    private readonly publisher: SocialPublisher,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) { }

  @Get('accounts')
  listAccounts(@Query('companyId') companyId?: string) {
    if (!companyId?.trim()) {
      throw new BadRequestException('companyId query parameter is required');
    }
    return this.publisher.listAccounts(companyId.trim());
  }

  @Post('connect')
  connect(@Body() body: unknown) {
    const dto = parseWithZod(ConnectSchema, body);
    return this.publisher.createConnectLink(
      dto.companyId,
      dto.platform,
      dto.redirectUrl,
    );
  }

  @Get('callback')
  async oauthCallback(
    @Query('companyId') companyId: string | undefined,
    @Query('platform') platform: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Query('error_description') errorDescription: string | undefined,
    @Res() res: Response,
  ) {
    let connectedCount = 0;
    let syncErr = '';
    if (companyId?.trim()) {
      try {
        const accounts = await this.publisher.listAccounts(companyId.trim());
        connectedCount = accounts.filter((a) => a.status === 'connected').length;
      } catch (err: any) {
        syncErr = err?.message || 'Could not sync Zernio accounts';
      }
    }
    const frontendBase =
      this.configService.get<string>('FRONTEND_URL')?.trim() ||
      'http://localhost:3000';
    const qs = new URLSearchParams();
    if (companyId) qs.set('companyId', companyId);

    if (oauthError || errorDescription || syncErr) {
      qs.set(
        'connect_error',
        errorDescription || oauthError || syncErr,
      );
    } else if (connectedCount === 0) {
      qs.set(
        'connect_error',
        `${platform || 'Social'} OAuth finished, but Zernio returned 0 connected accounts. Ensure you approved permissions & selected a channel.`,
      );
    } else if (platform) {
      qs.set('connected', platform);
    }

    res.redirect(`${frontendBase}/setup?${qs.toString()}`);
  }

  @Get('usage')
  usage() {
    return this.publisher.getMonthlyUsage();
  }

  @Post('webhook')
  @HttpCode(200)
  async webhook(@Req() req: RawBodyRequest<Request>, @Body() body: any) {
    const raw =
      req.rawBody || Buffer.from(JSON.stringify(body || {}), 'utf8');

    const ok = this.publisher.verifyWebhookSignature(raw, req.headers);
    if (!ok) {
      throw new UnauthorizedException('Invalid Zernio webhook signature');
    }

    const eventType = String(body?.event || body?.type || '').toLowerCase();
    const extPostId =
      body?.data?.post?._id ||
      body?.data?.post?.id ||
      body?.post?._id ||
      body?.postId;

    if (extPostId) {
      const existing = await this.prisma.post.findFirst({
        where: { externalPostId: String(extPostId) },
      });
      if (existing) {
        const platforms =
          body?.data?.post?.platforms || body?.post?.platforms || [];
        const urls: Record<string, string> = {};
        for (const p of Array.isArray(platforms) ? platforms : []) {
          if (p?.platform && p?.platformPostUrl) {
            urls[String(p.platform).toLowerCase()] = String(p.platformPostUrl);
          }
        }

        if (eventType.includes('published')) {
          await this.prisma.post.update({
            where: { id: existing.id },
            data: {
              status: PostStatus.published,
              ...(Object.keys(urls).length > 0
                ? { publishedUrls: urls as Prisma.InputJsonValue }
                : {}),
              error: null,
            },
          });
        } else if (eventType.includes('failed')) {
          await this.prisma.post.update({
            where: { id: existing.id },
            data: {
              status: PostStatus.failed,
              error: String(
                body?.data?.error ||
                body?.error ||
                'Zernio webhook reported publish failure',
              ),
            },
          });
        }
      }
    }

    const extAccountId =
      body?.data?.account?._id || body?.account?._id || body?.accountId;
    if (extAccountId && eventType.includes('disconnected')) {
      await this.prisma.socialAccount.updateMany({
        where: { externalAccountId: String(extAccountId) },
        data: { status: 'disconnected' },
      });
    }

    return { received: true, event: eventType || 'ok' };
  }
}
