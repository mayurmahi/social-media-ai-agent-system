import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './database/prisma.service';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('autopilot/status')
  autopilotStatus() {
    return {
      enabled: process.env.AUTOPILOT_ENABLED === 'true',
      intervalMin: Number(process.env.AUTOPILOT_INTERVAL_MIN) || 10,
    };
  }

  @Get('health')
  async getHealth() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      ok: true,
      db: 'connected',
      service: 'amaize-orbit-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
