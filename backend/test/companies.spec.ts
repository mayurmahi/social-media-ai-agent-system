import { afterAll, describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { LocalStorageService } from '../src/media/storage.service';
import { DriveService } from '../src/media/drive.service';
import { CompaniesService } from '../src/companies/companies.service';
import { UpsertCompanySchema } from '../src/companies/companies.schemas';

const prisma = new PrismaClient();

describe('Step 2 Companies, Storage & Drive Service', () => {
  const tempRoot = path.join(os.tmpdir(), `amaize-step2-test-${Date.now()}`);
  const createdIds: string[] = [];

  afterAll(async () => {
    for (const id of createdIds) {
      await prisma.company.deleteMany({ where: { id } });
    }
    await fs.rm(tempRoot, { recursive: true, force: true });
    await prisma.$disconnect();
  });

  function makeServices(driveKey?: string) {
    const config = {
      get: (key: string) => {
        if (key === 'STORAGE_DIR') return tempRoot;
        if (key === 'GOOGLE_DRIVE_API_KEY') return driveKey;
        return undefined;
      },
    } as any;

    const storage = new LocalStorageService(config);
    const drive = new DriveService(config, storage);
    const companies = new CompaniesService(prisma as any, storage, drive);
    return { storage, drive, companies };
  }

  it('extracts folder IDs and reports clear errors when Drive key missing or folder private', async () => {
    const { drive } = makeServices(undefined);

    expect(
      drive.extractFolderId(
        'https://drive.google.com/drive/folders/1AbCdEfGhIjK_987?usp=sharing',
      ),
    ).toBe('1AbCdEfGhIjK_987');
    expect(
      drive.extractFolderId('https://drive.google.com/open?id=XYZ_123'),
    ).toBe('XYZ_123');
    expect(drive.extractFolderId('not-a-url')).toBeNull();

    await expect(
      drive.importPublicFolder(
        'comp_1',
        'https://drive.google.com/drive/folders/1AbCdEfGhIjK_987',
      ),
    ).rejects.toThrow(/GOOGLE_DRIVE_API_KEY/i);

    const { drive: driveWithKey } = makeServices('fake-key-for-test');
    const spy = vi.spyOn(axios, 'get').mockRejectedValueOnce({
      response: { status: 403 },
    });

    await expect(
      driveWithKey.importPublicFolder(
        'comp_1',
        'https://drive.google.com/drive/folders/1PrivateFolderID',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    spy.mockRestore();
  });

  it('creates, updates, uploads local assets, and deletes assets cleanly', async () => {
    const { companies } = makeServices();

    const created = await companies.create({
      name: 'Step2 Test Robotics',
      website: 'https://robotics.example.com',
      industry: 'Industrial AI',
      driveLink: 'https://drive.google.com/drive/folders/1SamplePublicId',
      brandProfile: {
        tone: ['Confident', 'Educational'],
        language: 'English',
        colors: ['#ff8a4c'],
        usp: 'Zero-downtime factory inspection',
        audience: 'Plant managers',
        products: 'Vision AI cameras',
        postingFrequency: '5x / week',
        preferredTime: '19:00',
        format: '9:16 Reels / Shorts',
        cta: 'Book a demo',
        watermark: true,
        videoGate: 'Ask my OK first',
        replyGate: 'AI drafts, I approve',
        voiceover: 'AI Voice + Captions',
        guard: 'No pricing claims',
      },
    });
    createdIds.push(created.id);

    expect(created.name).toBe('Step2 Test Robotics');
    expect(created.brandProfile?.preferredTime).toBe('19:00');
    expect(created.assets).toHaveLength(1);
    expect(created.assets[0]?.type).toBe('drive_link');

    const updated = await companies.update(
      created.id,
      UpsertCompanySchema.parse({
        name: 'Step2 Test Robotics Updated',
        industry: 'Automation',
        brandProfile: {
          tone: ['Warm'],
          language: 'Hinglish',
          colors: ['#ff6b9d'],
          postingFrequency: '3x / week',
          preferredTime: '18:00',
          format: '9:16 Reels / Shorts',
          watermark: true,
          videoGate: 'Ask my OK first',
          replyGate: 'AI drafts, I approve',
          voiceover: 'AI Voice + Captions',
        },
      }),
    );
    expect(updated.name).toBe('Step2 Test Robotics Updated');
    expect(updated.brandProfile?.language).toBe('Hinglish');

    const uploaded = await companies.uploadAssets(created.id, 'image', [
      {
        originalname: 'hero-machine.png',
        mimetype: 'image/png',
        buffer: Buffer.from('fake-png-bytes'),
        size: 14,
      },
    ]);
    expect(uploaded).toHaveLength(1);
    expect(uploaded[0]?.type).toBe('image');
    expect(uploaded[0]?.urlOrPath).toContain(`/api/storage/${created.id}/`);

    const delRes = await companies.deleteAsset(created.id, uploaded[0].id);
    expect(delRes.deleted).toBe(true);
  });
});
