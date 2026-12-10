import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { StorageService, StoredFileResult } from './storage.service';

interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
}

@Injectable()
export class DriveService {
  constructor(
    private readonly configService: ConfigService,
    private readonly storage: StorageService,
  ) {}

  extractFolderId(url: string): string | null {
    const trimmed = url.trim();
    const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    if (folderMatch) return folderMatch[1];

    try {
      const parsed = new URL(trimmed);
      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) return idParam;
    } catch {
      return null;
    }
    return null;
  }

  async importPublicFolder(
    companyId: string,
    driveUrl: string,
  ): Promise<{ imported: StoredFileResult[]; skipped: number; folderId: string }> {
    const folderId = this.extractFolderId(driveUrl);
    if (!folderId) {
      throw new BadRequestException(
        'Invalid Google Drive folder link. Paste a URL like https://drive.google.com/drive/folders/<ID>',
      );
    }

    const apiKey = this.configService.get<string>('GOOGLE_DRIVE_API_KEY')?.trim();
    if (!apiKey) {
      throw new BadRequestException(
        'GOOGLE_DRIVE_API_KEY is not configured in backend/.env. Use direct photo upload for now or add the Drive API key.',
      );
    }

    let files: DriveFileMeta[] = [];
    try {
      const listRes = await axios.get<{ files?: DriveFileMeta[] }>(
        'https://www.googleapis.com/drive/v3/files',
        {
          params: {
            q: `'${folderId}' in parents and trashed = false`,
            fields: 'files(id,name,mimeType,size)',
            pageSize: 25,
            supportsAllDrives: true,
            includeItemsFromAllDrives: true,
            key: apiKey,
          },
          timeout: 15000,
        },
      );
      files = listRes.data.files || [];
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 403 || status === 404) {
        throw new BadRequestException(
          'This Google Drive folder is private or unavailable. Set folder sharing to "Anyone with the link can view", or upload images directly.',
        );
      }
      throw new BadRequestException(
        err?.response?.data?.error?.message ||
          'Failed to list Google Drive folder. Verify the link or upload images directly.',
      );
    }

    const mediaFiles = files
      .filter(
        (f) =>
          f.mimeType?.startsWith('image/') || f.mimeType?.startsWith('video/'),
      )
      .slice(0, 12);

    if (mediaFiles.length === 0) {
      throw new BadRequestException(
        'No public image/video files found in this Drive folder (make sure sharing is "Anyone with the link" and folder contains images).',
      );
    }

    const imported: StoredFileResult[] = [];
    let skipped = files.length - mediaFiles.length;

    for (const file of mediaFiles) {
      try {
        const binRes = await axios.get<ArrayBuffer>(
          `https://www.googleapis.com/drive/v3/files/${file.id}`,
          {
            params: { alt: 'media', key: apiKey },
            responseType: 'arraybuffer',
            timeout: 30000,
          },
        );
        const saved = await this.storage.saveFile(
          companyId,
          file.name,
          file.mimeType,
          Buffer.from(binRes.data),
        );
        imported.push(saved);
      } catch {
        skipped += 1;
      }
    }

    if (imported.length === 0) {
      throw new BadRequestException(
        'Could not download files from this Drive folder. Check that files are shared publicly ("Anyone with the link").',
      );
    }

    return { imported, skipped, folderId };
  }
}
