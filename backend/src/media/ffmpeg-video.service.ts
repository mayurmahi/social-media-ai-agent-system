import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { StorageService, StoredFileResult } from './storage.service';
import { synthesize } from './tts';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ffmpegStatic = require('ffmpeg-static');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ffprobeStatic = require('ffprobe-static');

const execFileAsync = promisify(execFile);

export interface RenderSlideInput {
  index: number;
  headline: string;
  body: string;
  durationSec: number;
}

export interface RenderReelParams {
  companyId: string;
  postId: string;
  imageUrls: string[];
  logoUrl: string | null;
  watermark: boolean;
  brandColorHex?: string;
  slides: RenderSlideInput[];
  feedback?: string;
  voiceover?: boolean;
  language?: string;
}

export interface RenderReelResult {
  stored: StoredFileResult;
  width: number;
  height: number;
  durationSec: number;
  sizeBytes: number;
  videoCodec: string;
  audioCodec: string;
  scenes: Array<{
    index: number;
    text: string;
    assetUrl: string | null;
    durationSec: number;
  }>;
}

@Injectable()
export class FfmpegVideoService {
  private readonly logger = new Logger(FfmpegVideoService.name);

  constructor(private readonly storage: StorageService) {}

  private getFfmpegPath(): string {
    const bin =
      typeof ffmpegStatic === 'string'
        ? ffmpegStatic
        : (ffmpegStatic as { default?: string })?.default;
    if (!bin) {
      throw new Error('FFmpeg binary not found (ffmpeg-static missing)');
    }
    return bin;
  }

  private getFfprobePath(): string {
    const bin =
      (ffprobeStatic as { path?: string })?.path ||
      (ffprobeStatic as { default?: { path?: string } })?.default?.path;
    if (!bin) {
      throw new Error('FFprobe binary not found (ffprobe-static missing)');
    }
    return bin;
  }

  private async resolveFontArg(): Promise<string> {
    const candidates = [
      'C:/Windows/Fonts/segoeui.ttf',
      'C:/Windows/Fonts/arial.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
      '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    ];
    for (const font of candidates) {
      try {
        await fs.access(font);
        const escaped = font.replace(/\\/g, '/').replace(/:/g, '\\:');
        return `fontfile='${escaped}':`;
      } catch {
        // try next font
      }
    }
    return '';
  }

  private resolveLocalAssetPath(
    companyId: string,
    urlOrPath: string | null,
  ): string | null {
    if (!urlOrPath) return null;
    const cleaned = urlOrPath.replace(/^\/?api\/storage\//, '');
    const parts = cleaned.split('/').filter(Boolean);
    if (parts.length === 2) {
      return this.storage.getLocalPath(parts[0], parts[1]);
    }
    const filename = path.basename(cleaned);
    return this.storage.getLocalPath(companyId, filename);
  }

  private wrapLines(text: string, maxChars: number): string {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      if ((current + ' ' + w).trim().length <= maxChars) {
        current = (current + ' ' + w).trim();
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, 3).join('\n');
  }

  private escapeFilterPath(filePath: string): string {
    return filePath.replace(/\\/g, '/').replace(/:/g, '\\:');
  }

  private normalizeHex(hex?: string): string {
    const clean = (hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return `0x${clean}`;
    }
    return '0x1e0e3a';
  }

  async probeVideo(filePath: string): Promise<{
    width: number;
    height: number;
    durationSec: number;
    sizeBytes: number;
    videoCodec: string;
    audioCodec: string;
  }> {
    const ffprobe = this.getFfprobePath();
    const { stdout } = await execFileAsync(ffprobe, [
      '-v',
      'error',
      '-show_entries',
      'format=duration,size:stream=codec_name,codec_type,width,height',
      '-of',
      'json',
      filePath,
    ]);

    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string; size?: string };
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
      }>;
    };

    const vStream = parsed.streams?.find((s) => s.codec_type === 'video');
    const aStream = parsed.streams?.find((s) => s.codec_type === 'audio');

    return {
      width: Number(vStream?.width || 0),
      height: Number(vStream?.height || 0),
      durationSec: Number(Number(parsed.format?.duration || 0).toFixed(2)),
      sizeBytes: Number(parsed.format?.size || 0),
      videoCodec: vStream?.codec_name || 'unknown',
      audioCodec: aStream?.codec_name || 'none',
    };
  }

  private async generateAiSlideVisuals(
    slides: RenderSlideInput[],
    workDir: string,
    postId: string,
  ): Promise<Array<{ url: string; filePath: string }>> {
    const seedBase = postId
      .split('')
      .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 17);

    const tasks = slides.map(async (slide, idx) => {
      const cleanPrompt = `${slide.headline}. ${slide.body}`
        .replace(/[^\w\s,.-]/g, ' ')
        .trim()
        .slice(0, 180);
      const prompt = `${cleanPrompt}, modern editorial photography, cinematic lighting, vibrant colors, vertical 9:16 composition, no text, no watermark`;
      const seed = Math.abs(seedBase + idx * 97);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=720&height=1280&nologo=true&seed=${seed}`;
      const res = await axios.get<ArrayBuffer>(url, {
        responseType: 'arraybuffer',
        timeout: 25000,
        headers: { 'User-Agent': 'amAIze-Orbit/1.0' },
      });
      const buf = Buffer.from(res.data);
      if (buf.length < 5000) {
        throw new Error(`Image too small (${buf.length} bytes)`);
      }
      const outPath = path.join(workDir, `ai-slide-${idx}.jpg`);
      await fs.writeFile(outPath, buf);
      return { url, filePath: outPath };
    });

    const settled = await Promise.allSettled(tasks);
    const results: Array<{ url: string; filePath: string }> = [];
    for (const item of settled) {
      if (item.status === 'fulfilled') {
        results.push(item.value);
      }
    }
    this.logger.log(
      `Generated ${results.length}/${slides.length} free AI slide visuals for post ${postId}`,
    );
    return results;
  }

  async renderReel(params: RenderReelParams): Promise<RenderReelResult> {
    const ffmpeg = this.getFfmpegPath();
    const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'amaize-ffmpeg-'));

    try {
      const usableImages: Array<{ url: string; filePath: string }> = [];
      for (const url of params.imageUrls) {
        const local = this.resolveLocalAssetPath(params.companyId, url);
        if (!local) continue;
        try {
          await fs.access(local);
          usableImages.push({ url, filePath: local });
        } catch {
          // ignore missing asset file
        }
      }

      if (usableImages.length === 0 && params.slides.length > 0) {
        try {
          const aiImages = await this.generateAiSlideVisuals(
            params.slides,
            workDir,
            params.postId,
          );
          usableImages.push(...aiImages);
        } catch (err: any) {
          this.logger.warn(
            `AI slide visual generation skipped, using solid brand backdrop: ${err?.message}`,
          );
        }
      }

      if (
        params.feedback &&
        /reverse|swap|order/i.test(params.feedback) &&
        usableImages.length > 1
      ) {
        usableImages.reverse();
      }

      let logoPath: string | null = null;
      if (params.watermark && params.logoUrl) {
        const candidate = this.resolveLocalAssetPath(
          params.companyId,
          params.logoUrl,
        );
        if (candidate) {
          try {
            await fs.access(candidate);
            logoPath = candidate;
          } catch {
            logoPath = null;
          }
        }
      }

      const paceFactor = params.feedback
        ? /fast|quick|shorter/i.test(params.feedback)
          ? 0.8
          : /slow|longer/i.test(params.feedback)
            ? 1.25
            : 1
        : 1;

      const fontPrefix = await this.resolveFontArg();
      const bgHex = this.normalizeHex(params.brandColorHex);
      const args: string[] = ['-y'];
      const filterParts: string[] = [];
      const concatLabels: string[] = [];
      const scenesOut: RenderReelResult['scenes'] = [];

      let totalDuration = 0;

      // Voice per slide, so speech stays in sync with the on-screen text.
      let voices: Array<{ file: string; sec: number }> = [];
      if (params.voiceover) {
        try {
          for (let i = 0; i < params.slides.length; i++) {
            const file = path.join(workDir, `voice-${i}.mp3`);
            const s = params.slides[i];
            await synthesize(`${s.headline}. ${s.body}`, path.join(workDir, `voice-${i}.txt`), file, params.language);
            voices.push({ file, sec: (await this.probeVideo(file)).durationSec });
          }
        } catch (err: any) {
          this.logger.warn(`Voiceover failed, rendering silent video: ${err?.message}`);
          voices = [];
        }
      }

      for (let i = 0; i < params.slides.length; i++) {
        const slide = params.slides[i];
        const sec = voices.length
          ? Math.min(20, Math.ceil(voices[i].sec + 0.4))
          : Math.max(2, Math.min(8, Math.round((slide.durationSec || 4) * paceFactor)));
        const frames = sec * 25;
        totalDuration += sec;

        const img =
          usableImages.length > 0
            ? usableImages[i % usableImages.length]
            : null;

        if (img) {
          args.push('-i', img.filePath);
        } else {
          args.push(
            '-f',
            'lavfi',
            '-t',
            String(sec),
            '-i',
            `color=c=${bgHex}:s=1080x1920:r=25`,
          );
        }

        const headlineFile = path.join(workDir, `head-${i}.txt`);
        const bodyFile = path.join(workDir, `body-${i}.txt`);
        await fs.writeFile(
          headlineFile,
          this.wrapLines(slide.headline, 24),
          'utf8',
        );
        await fs.writeFile(
          bodyFile,
          this.wrapLines(slide.body, 36),
          'utf8',
        );

        const headEsc = this.escapeFilterPath(headlineFile);
        const bodyEsc = this.escapeFilterPath(bodyFile);

        // Alternate subtle Ken Burns zoom-in / zoom-out when reusing photos
        const zoomExpr =
          i % 2 === 0
            ? `min(zoom+0.0012,1.12)`
            : `if(eq(on,1),1.12,max(zoom-0.0012,1.0))`;

        const baseChain = img
          ? `[${i}:v]split=2[bg${i}][fg${i}];` +
            `[bg${i}]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=28,eq=brightness=-0.18,loop=loop=-1:size=1:start=0,trim=duration=${sec},setpts=PTS-STARTPTS,fps=25,setsar=1[bgl${i}];` +
            `[fg${i}]format=yuva420p,scale=1040:980:force_original_aspect_ratio=decrease,pad=1040:980:(ow-iw)/2:(oh-ih)/2:color=0x00000000,zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1040x980:fps=25,setsar=1[fgl${i}];` +
            `[bgl${i}][fgl${i}]overlay=(W-w)/2:250`
          : `[${i}:v]setsar=1`;

        const overlayChain =
          `${baseChain},` +
          `drawbox=x=44:y=1290:w=992:h=380:color=0x0b0518@0.82:t=fill,` +
          `drawtext=${fontPrefix}textfile='${headEsc}':fontcolor=0xffffff:fontsize=52:x=(w-text_w)/2:y=1345:line_spacing=10,` +
          `drawtext=${fontPrefix}textfile='${bodyEsc}':fontcolor=0xe9d5ff:fontsize=34:x=(w-text_w)/2:y=1490:line_spacing=8` +
          `[v${i}]`;

        filterParts.push(overlayChain);
        concatLabels.push(`[v${i}]`);

        scenesOut.push({
          index: slide.index,
          text: `${slide.headline} — ${slide.body}`,
          assetUrl: img?.url || null,
          durationSec: sec,
        });
      }

      let nextInputIdx = params.slides.length;
      let logoInputIdx = -1;
      if (logoPath) {
        logoInputIdx = nextInputIdx++;
        args.push('-i', logoPath);
      }

      let audioMap: string;
      if (voices.length) {
        voices.forEach((v, i) => {
          args.push('-i', v.file);
          filterParts.push(
            `[${nextInputIdx++}:a]aresample=44100,apad,atrim=0:${scenesOut[i].durationSec},asetpts=PTS-STARTPTS[a${i}]`,
          );
        });
        filterParts.push(`${voices.map((_, i) => `[a${i}]`).join('')}concat=n=${voices.length}:v=0:a=1[aout]`);
        audioMap = '[aout]';
      } else {
        audioMap = `${nextInputIdx++}:a`;
        args.push('-f', 'lavfi', '-t', String(totalDuration), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
      }

      filterParts.push(
        `${concatLabels.join('')}concat=n=${params.slides.length}:v=1:a=0[vcat]`,
      );

      let finalVideoLabel = '[vcat]';
      if (logoInputIdx >= 0) {
        filterParts.push(
          `[${logoInputIdx}:v]scale=150:-1[logo];[vcat][logo]overlay=48:56[vout]`,
        );
        finalVideoLabel = '[vout]';
      }

      const outFile = path.join(workDir, `reel-${params.postId}.mp4`);
      args.push(
        '-filter_complex',
        filterParts.join(';'),
        '-map',
        finalVideoLabel,
        '-map',
        audioMap,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '24',
        '-maxrate',
        '2500k',
        '-bufsize',
        '5000k',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-t',
        String(totalDuration),
        '-movflags',
        '+faststart',
        outFile,
      );

      this.logger.log(
        `Rendering 9:16 reel for post ${params.postId} (${params.slides.length} slides, ${totalDuration}s, ${usableImages.length} images)...`,
      );

      await execFileAsync(ffmpeg, args, { maxBuffer: 10 * 1024 * 1024 });

      const probe = await this.probeVideo(outFile);
      const mp4Buffer = await fs.readFile(outFile);
      if (mp4Buffer.length > 50 * 1024 * 1024) {
        throw new Error(
          `Rendered video exceeds 50MB limit (${(mp4Buffer.length / 1024 / 1024).toFixed(1)}MB)`,
        );
      }

      const stored = await this.storage.saveFile(
        params.companyId,
        `reel-${params.postId}.mp4`,
        'video/mp4',
        mp4Buffer,
      );

      return {
        stored,
        width: probe.width || 1080,
        height: probe.height || 1920,
        durationSec: probe.durationSec || totalDuration,
        sizeBytes: probe.sizeBytes || mp4Buffer.length,
        videoCodec: probe.videoCodec,
        audioCodec: probe.audioCodec,
        scenes: scenesOut,
      };
    } finally {
      await fs.rm(workDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}
