import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssetType, CompanyAsset } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { DriveService } from '../media/drive.service';
import { StorageService } from '../media/storage.service';
import { UpsertCompanyInput } from './companies.schemas';

export interface UploadedFilePayload {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly drive: DriveService,
  ) {}

  async list() {
    return this.prisma.company.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        brandProfile: true,
        assets: { orderBy: { createdAt: 'desc' } },
        socialAccounts: true,
        _count: { select: { posts: true } },
      },
    });
  }

  async findOne(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: {
        brandProfile: true,
        assets: { orderBy: { createdAt: 'desc' } },
        socialAccounts: true,
      },
    });
    if (!company) {
      throw new NotFoundException(`Company ${id} not found`);
    }
    return company;
  }

  async create(input: UpsertCompanyInput) {
    const bp = input.brandProfile;
    return this.prisma.company.create({
      data: {
        name: input.name.trim(),
        website: input.website?.trim() || null,
        industry: input.industry?.trim() || null,
        brandProfile: bp
          ? {
              create: {
                tone: bp.tone,
                language: bp.language,
                colors: bp.colors,
                usp: bp.usp || null,
                audience: bp.audience || null,
                products: bp.products || null,
                postingFrequency: bp.postingFrequency,
                preferredTime: bp.preferredTime,
                format: bp.format,
                cta: bp.cta || null,
                watermark: bp.watermark,
                videoGate: bp.videoGate,
                replyGate: bp.replyGate,
                voiceover: bp.voiceover,
                guard: bp.guard || null,
              },
            }
          : undefined,
        assets: input.driveLink?.trim()
          ? {
              create: [
                {
                  type: AssetType.drive_link,
                  urlOrPath: input.driveLink.trim(),
                  filename: 'Google Drive Folder',
                },
              ],
            }
          : undefined,
      },
      include: {
        brandProfile: true,
        assets: { orderBy: { createdAt: 'desc' } },
        socialAccounts: true,
      },
    });
  }

  async update(id: string, input: UpsertCompanyInput) {
    await this.findOne(id);
    const bp = input.brandProfile;

    await this.prisma.company.update({
      where: { id },
      data: {
        name: input.name.trim(),
        website: input.website?.trim() || null,
        industry: input.industry?.trim() || null,
        brandProfile: bp
          ? {
              upsert: {
                create: {
                  tone: bp.tone,
                  language: bp.language,
                  colors: bp.colors,
                  usp: bp.usp || null,
                  audience: bp.audience || null,
                  products: bp.products || null,
                  postingFrequency: bp.postingFrequency,
                  preferredTime: bp.preferredTime,
                  format: bp.format,
                  cta: bp.cta || null,
                  watermark: bp.watermark,
                  videoGate: bp.videoGate,
                  replyGate: bp.replyGate,
                  voiceover: bp.voiceover,
                  guard: bp.guard || null,
                },
                update: {
                  tone: bp.tone,
                  language: bp.language,
                  colors: bp.colors,
                  usp: bp.usp || null,
                  audience: bp.audience || null,
                  products: bp.products || null,
                  postingFrequency: bp.postingFrequency,
                  preferredTime: bp.preferredTime,
                  format: bp.format,
                  cta: bp.cta || null,
                  watermark: bp.watermark,
                  videoGate: bp.videoGate,
                  replyGate: bp.replyGate,
                  voiceover: bp.voiceover,
                  guard: bp.guard || null,
                },
              },
            }
          : undefined,
      },
    });

    if (input.driveLink !== undefined) {
      await this.prisma.companyAsset.deleteMany({
        where: { companyId: id, type: AssetType.drive_link },
      });
      if (input.driveLink.trim()) {
        await this.prisma.companyAsset.create({
          data: {
            companyId: id,
            type: AssetType.drive_link,
            urlOrPath: input.driveLink.trim(),
            filename: 'Google Drive Folder',
          },
        });
      }
    }

    return this.findOne(id);
  }

  async uploadAssets(
    companyId: string,
    requestedType: string | undefined,
    files: UploadedFilePayload[],
  ) {
    await this.findOne(companyId);
    if (!files || files.length === 0) {
      throw new BadRequestException('Select at least one file to upload');
    }

    const normalizedType: AssetType =
      requestedType === 'logo'
        ? AssetType.logo
        : requestedType === 'video'
          ? AssetType.video
          : AssetType.image;

    if (normalizedType === AssetType.logo) {
      const oldLogos = await this.prisma.companyAsset.findMany({
        where: { companyId, type: AssetType.logo },
      });
      for (const old of oldLogos) {
        await this.storage.deleteByUrlOrKey(old.urlOrPath);
      }
      await this.prisma.companyAsset.deleteMany({
        where: { companyId, type: AssetType.logo },
      });
    }

    const created: CompanyAsset[] = [];
    for (const file of files) {
      const effectiveType =
        normalizedType === AssetType.logo
          ? AssetType.logo
          : file.mimetype?.startsWith('video/')
            ? AssetType.video
            : AssetType.image;

      const saved = await this.storage.saveFile(
        companyId,
        file.originalname,
        file.mimetype,
        file.buffer,
      );

      const record = await this.prisma.companyAsset.create({
        data: {
          companyId,
          type: effectiveType,
          urlOrPath: saved.urlPath,
          filename: file.originalname,
          mimeType: saved.mimeType,
        },
      });
      created.push(record);
    }

    return created;
  }

  async importDriveFolder(companyId: string, driveLink: string) {
    await this.findOne(companyId);

    await this.prisma.companyAsset.deleteMany({
      where: { companyId, type: AssetType.drive_link },
    });
    await this.prisma.companyAsset.create({
      data: {
        companyId,
        type: AssetType.drive_link,
        urlOrPath: driveLink.trim(),
        filename: 'Google Drive Folder',
      },
    });

    const result = await this.drive.importPublicFolder(companyId, driveLink);

    const created: CompanyAsset[] = [];
    for (const saved of result.imported) {
      const type = saved.mimeType.startsWith('video/')
        ? AssetType.video
        : AssetType.image;
      const asset = await this.prisma.companyAsset.create({
        data: {
          companyId,
          type,
          urlOrPath: saved.urlPath,
          filename: saved.filename,
          mimeType: saved.mimeType,
        },
      });
      created.push(asset);
    }

    return {
      importedCount: created.length,
      skippedCount: result.skipped,
      assets: created,
    };
  }

  async deleteAsset(companyId: string, assetId: string) {
    const asset = await this.prisma.companyAsset.findFirst({
      where: { id: assetId, companyId },
    });
    if (!asset) {
      throw new NotFoundException('Asset not found');
    }
    await this.storage.deleteByUrlOrKey(asset.urlOrPath);
    await this.prisma.companyAsset.delete({ where: { id: assetId } });
    return { deleted: true, id: assetId };
  }
}
