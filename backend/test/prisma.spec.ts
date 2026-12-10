import { describe, expect, it, afterAll } from 'vitest';
import { PrismaClient, PostStatus } from '@prisma/client';

const prisma = new PrismaClient();

describe('Step 1 Prisma Schema', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates and reads Company, CompanyAsset, BrandProfile, SocialAccount, Post, and AgentLog', async () => {
    const company = await prisma.company.create({
      data: {
        name: 'Test Studio Co',
        website: 'https://example.com',
        industry: 'Robotics',
        assets: {
          create: [
            {
              type: 'logo',
              urlOrPath: '/storage/test/logo.png',
              filename: 'logo.png',
            },
          ],
        },
        brandProfile: {
          create: {
            tone: ['Warm', 'Confident'],
            language: 'English',
            colors: ['#ff6b9d', '#ff8a4c'],
            usp: 'Precision automation',
            audience: 'Manufacturing owners',
            products: 'CNC controllers',
            postingFrequency: '3x / week',
            preferredTime: '18:00',
          },
        },
        socialAccounts: {
          create: [
            {
              platform: 'youtube',
              provider: 'zernio',
              externalAccountId: 'acc_test_yt_1',
              status: 'connected',
            },
          ],
        },
      },
      include: {
        assets: true,
        brandProfile: true,
        socialAccounts: true,
      },
    });

    const post = await prisma.post.create({
      data: {
        companyId: company.id,
        status: PostStatus.planned,
        topic: 'Factory automation overview',
        logs: {
          create: [
            {
              agent: 'BrandIntake',
              input: { companyId: company.id },
              output: { ok: true },
              status: 'completed',
            },
          ],
        },
      },
      include: { logs: true },
    });

    expect(company.assets).toHaveLength(1);
    expect(company.brandProfile?.language).toBe('English');
    expect(company.socialAccounts[0]?.provider).toBe('zernio');
    expect(post.status).toBe(PostStatus.planned);
    expect(post.logs).toHaveLength(1);

    await prisma.company.delete({ where: { id: company.id } });
  });
});
