import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { StorageService } from './storage.service';

@Controller('storage')
export class MediaController {
  constructor(private readonly storage: StorageService) {}

  @Get(':companyId/:filename')
  async serveFile(
    @Param('companyId') companyId: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const ext = path.extname(filename).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
    };
    const mime = mimeMap[ext] || 'application/octet-stream';

    try {
      const localPath = this.storage.getLocalPath(companyId, filename);
      await fs.access(localPath);
      res.setHeader('Content-Type', mime);
      res.sendFile(localPath);
    } catch {
      try {
        const buf = await this.storage.readFile(companyId, filename);
        res.setHeader('Content-Type', mime);
        res.send(buf);
      } catch {
        throw new NotFoundException('Asset not found');
      }
    }
  }
}
