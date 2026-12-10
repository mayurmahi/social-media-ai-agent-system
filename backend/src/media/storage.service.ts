import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export interface StoredFileResult {
  key: string;
  urlPath: string;
  filename: string;
  mimeType: string;
  size: number;
}

export abstract class StorageService {
  abstract saveFile(
    companyId: string,
    filename: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<StoredFileResult>;

  abstract readFile(companyId: string, filename: string): Promise<Buffer>;

  abstract deleteByUrlOrKey(urlOrKey: string): Promise<void>;

  abstract getLocalPath(companyId: string, filename: string): string;
}

@Injectable()
export class LocalStorageService extends StorageService {
  private readonly rootDir: string;

  constructor(private readonly configService: ConfigService) {
    super();
    const configured =
      this.configService.get<string>('STORAGE_DIR') || './storage';
    this.rootDir = path.resolve(process.cwd(), configured);
  }

  private sanitizeFilename(name: string): string {
    const base = path.basename(name || 'asset.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
    return base || 'asset.bin';
  }

  private sanitizeCompanyId(companyId: string): string {
    return companyId.replace(/[^a-zA-Z0-9_-]/g, '');
  }

  getLocalPath(companyId: string, filename: string): string {
    const safeCompany = this.sanitizeCompanyId(companyId);
    const safeFile = path.basename(filename);
    return path.join(this.rootDir, safeCompany, safeFile);
  }

  async saveFile(
    companyId: string,
    filename: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<StoredFileResult> {
    const safeCompany = this.sanitizeCompanyId(companyId);
    const dir = path.join(this.rootDir, safeCompany);
    await fs.mkdir(dir, { recursive: true });

    const stamped = `${Date.now()}-${this.sanitizeFilename(filename)}`;
    const fullPath = path.join(dir, stamped);
    await fs.writeFile(fullPath, buffer);

    const key = `${safeCompany}/${stamped}`;
    return {
      key,
      urlPath: `/api/storage/${key}`,
      filename: stamped,
      mimeType: mimeType || 'application/octet-stream',
      size: buffer.length,
    };
  }

  async readFile(companyId: string, filename: string): Promise<Buffer> {
    const target = this.getLocalPath(companyId, filename);
    return fs.readFile(target);
  }

  async deleteByUrlOrKey(urlOrKey: string): Promise<void> {
    if (!urlOrKey || urlOrKey.startsWith('http://') || urlOrKey.startsWith('https://')) {
      return;
    }
    const clean = urlOrKey.replace(/^\/?api\/storage\//, '');
    const parts = clean.split('/').filter(Boolean);
    if (parts.length !== 2) return;
    const target = this.getLocalPath(parts[0], parts[1]);
    await fs.unlink(target).catch(() => undefined);
  }
}
