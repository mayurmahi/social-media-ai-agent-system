import { afterAll, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import { FfmpegVideoService } from '../src/media/ffmpeg-video.service';
import { LocalStorageService } from '../src/media/storage.service';
import { VideoProducerAgent } from '../src/agents/video-producer.agent';

const execFileAsync = promisify(execFile);

describe('Step 5 FFmpeg Video Rendering Pipeline', () => {
  const tempRoot = path.join(os.tmpdir(), `amaize-ffmpeg-test-${Date.now()}`);

  afterAll(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  function makeServices() {
    const config = {
      get: (key: string) => (key === 'STORAGE_DIR' ? tempRoot : undefined),
    } as any;
    const storage = new LocalStorageService(config);
    const ffmpeg = new FfmpegVideoService(storage);
    const agent = new VideoProducerAgent(ffmpeg);
    return { storage, ffmpeg, agent };
  }

  it(
    'renders 1080x1920 H.264/AAC MP4 with single photo Ken Burns loop + watermark',
    async () => {
      const { storage, ffmpeg, agent } = makeServices();
      const companyId = 'comp_ffmpeg_sample';

      // Create 1 sample image (JPG) and 1 sample logo (PNG) using FFmpeg lavfi
      const tmpAssetDir = path.join(tempRoot, '_seed');
      await fs.mkdir(tmpAssetDir, { recursive: true });
      const jpgPath = path.join(tmpAssetDir, 'photo.jpg');
      const pngPath = path.join(tmpAssetDir, 'logo.png');

      await execFileAsync(ffmpegStatic!, [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'testsrc=duration=1:size=800x600:rate=1',
        '-frames:v',
        '1',
        jpgPath,
      ]);
      await execFileAsync(ffmpegStatic!, [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=0xff6b9d:s=200x80:d=1',
        '-frames:v',
        '1',
        pngPath,
      ]);

      const storedPhoto = await storage.saveFile(
        companyId,
        'sample-photo.jpg',
        'image/jpeg',
        await fs.readFile(jpgPath),
      );
      const storedLogo = await storage.saveFile(
        companyId,
        'sample-logo.png',
        'image/png',
        await fs.readFile(pngPath),
      );

      const output = await agent.run({
        companyId,
        postId: 'post_sample_1',
        brandBrief: {
          companyId,
          companyName: 'amAIze Sample',
          website: 'https://amaize.in',
          industry: 'Robotics',
          tones: ['Warm', 'Confident'],
          language: 'English',
          colors: ['#ff6b9d'],
          usp: 'Fast automation',
          audience: 'Engineers',
          products: 'Robots',
          postingFrequency: '3x / week',
          preferredTime: '18:00',
          format: '9:16 Reels / Shorts',
          cta: 'Book demo',
          watermark: true,
          voiceover: 'AI Voice + Captions',
          guard: null,
          assetSummary: {
            logoUrl: storedLogo.urlPath,
            imageUrls: [storedPhoto.urlPath],
            videoCount: 0,
            driveLink: null,
          },
        },
        copy: {
          title: 'Sample Vertical Reel',
          hook: 'Build faster today.',
          slides: [
            { index: 1, headline: 'Step 1', body: 'Upload 1 photo once', durationSec: 2 },
            { index: 2, headline: 'Step 2', body: 'AI zooms cleanly', durationSec: 2 },
            { index: 3, headline: 'Step 3', body: 'Approve & ship live', durationSec: 2 },
          ],
          voiceoverScript:
            'Upload one photo once and let FFmpeg compose a clean 9:16 video with overlays and watermark.',
          cta: 'Try amAIze Orbit',
          hashtags: ['#AI', '#Automation', '#Reels'],
          captions: {
            youtube: 'Sample YouTube Short #AI #Automation #Reels',
            instagram: 'Sample Instagram Reel #AI #Automation #Reels',
            linkedin: 'Sample LinkedIn Video #AI #Automation #Reels',
          },
        },
      });

      expect(output.mode).toBe('ffmpeg_rendered');
      expect(output.width).toBe(1080);
      expect(output.height).toBe(1920);
      expect(output.videoPath).toContain(`/api/storage/${companyId}/`);
      expect(output.scenes).toHaveLength(3);

      const renderedFilename = path.basename(output.videoPath!);
      const localMp4 = storage.getLocalPath(companyId, renderedFilename);
      const probed = await ffmpeg.probeVideo(localMp4);

      expect(probed.width).toBe(1080);
      expect(probed.height).toBe(1920);
      expect(probed.videoCodec).toBe('h264');
      expect(probed.audioCodec).toBe('aac');
      expect(probed.durationSec).toBeGreaterThanOrEqual(5.5);
      expect(probed.sizeBytes).toBeGreaterThan(5000);
      expect(probed.sizeBytes).toBeLessThan(50 * 1024 * 1024);
    },
    30000,
  );

  it(
    'falls back cleanly to branded canvas slides when company has 0 images',
    async () => {
      const { ffmpeg, storage } = makeServices();
      const companyId = 'comp_no_images';

      const res = await ffmpeg.renderReel({
        companyId,
        postId: 'post_no_img',
        imageUrls: [],
        logoUrl: null,
        watermark: false,
        brandColorHex: '#3b82f6',
        slides: [
          { index: 1, headline: 'No Photo Mode', body: 'Clean brand background', durationSec: 2 },
          { index: 2, headline: 'Still Works', body: 'Ready for approval', durationSec: 2 },
        ],
      });

      const localMp4 = storage.getLocalPath(companyId, res.stored.filename);
      const probed = await ffmpeg.probeVideo(localMp4);

      expect(probed.width).toBe(1080);
      expect(probed.height).toBe(1920);
      expect(probed.videoCodec).toBe('h264');
      expect(probed.audioCodec).toBe('aac');
      expect(probed.durationSec).toBeGreaterThanOrEqual(3.5);
    },
    30000,
  );
});
