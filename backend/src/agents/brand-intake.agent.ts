import { Injectable, NotFoundException } from '@nestjs/common';
import { AssetType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { BrandBrief, BrandBriefSchema } from './agent.schemas';

@Injectable()
export class BrandIntakeAgent {
  readonly name = 'BrandIntake';

  constructor(private readonly prisma: PrismaService) {}

  async run(companyId: string): Promise<BrandBrief> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      include: {
        brandProfile: true,
        assets: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!company) {
      throw new NotFoundException(`Company ${companyId} not found`);
    }

    const bp = company.brandProfile;
    const rawTones = Array.isArray(bp?.tone) ? (bp?.tone as string[]) : [];
    const rawColors = Array.isArray(bp?.colors) ? (bp?.colors as string[]) : [];

    const logo = company.assets.find((a) => a.type === AssetType.logo);
    const images = company.assets
      .filter((a) => a.type === AssetType.image)
      .map((a) => a.urlOrPath);
    const videoCount = company.assets.filter(
      (a) => a.type === AssetType.video,
    ).length;
    const driveAsset = company.assets.find(
      (a) => a.type === AssetType.drive_link,
    );

    const brief = {
      companyId: company.id,
      companyName: company.name,
      website: company.website,
      industry: company.industry,
      tones: rawTones.length > 0 ? rawTones : ['Warm', 'Confident'],
      language: bp?.language || 'English',
      colors: rawColors.length > 0 ? rawColors : ['#ff6b9d'],
      usp: bp?.usp || null,
      audience: bp?.audience || null,
      products: bp?.products || null,
      postingFrequency: bp?.postingFrequency || '3x / week',
      preferredTime: bp?.preferredTime || '18:00',
      format: bp?.format || '9:16 Reels / Shorts',
      cta: bp?.cta || null,
      watermark: bp?.watermark ?? true,
      voiceover: bp?.voiceover || 'AI Voice + Captions',
      guard: bp?.guard || null,
      assetSummary: {
        logoUrl: logo?.urlOrPath || null,
        imageUrls: images,
        videoCount,
        driveLink: driveAsset?.urlOrPath || null,
      },
    };

    return BrandBriefSchema.parse(brief);
  }
}
