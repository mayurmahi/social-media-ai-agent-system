import { Injectable, Optional } from '@nestjs/common';
import {
  VideoProducerInput,
  VideoProducerInputSchema,
  VideoProducerOutput,
  VideoProducerOutputSchema,
} from './agent.schemas';
import { FfmpegVideoService } from '../media/ffmpeg-video.service';

@Injectable()
export class VideoProducerAgent {
  readonly name = 'VideoProducer';

  constructor(
    @Optional() private readonly ffmpegService?: FfmpegVideoService,
  ) {}

  async run(rawInput: VideoProducerInput): Promise<VideoProducerOutput> {
    const input = VideoProducerInputSchema.parse(rawInput);
    const images = input.brandBrief.assetSummary.imageUrls;

    if (!this.ffmpegService) {
      const scenes = input.copy.slides.map((slide, idx) => ({
        index: slide.index,
        text: `${slide.headline} — ${slide.body}`,
        assetUrl: images.length > 0 ? images[idx % images.length] : null,
        durationSec: slide.durationSec,
      }));
      const durationSec = scenes.reduce((acc, s) => acc + s.durationSec, 0);
      return VideoProducerOutputSchema.parse({
        mode: 'storyboard_stub',
        videoPath: null,
        durationSec,
        width: 1080,
        height: 1920,
        scenes,
        note: `Storyboard only (${scenes.length} scenes; FFmpeg service unavailable).`,
      });
    }

    const rendered = await this.ffmpegService.renderReel({
      companyId: input.companyId,
      postId: input.postId,
      imageUrls: images,
      logoUrl: input.brandBrief.assetSummary.logoUrl,
      watermark: input.brandBrief.watermark,
      brandColorHex: input.brandBrief.colors[0],
      slides: input.copy.slides,
      feedback: input.feedback,
      voiceover: /voice/i.test(input.brandBrief.voiceover),
      language: input.brandBrief.language,
    });

    const sizeMb = (rendered.sizeBytes / (1024 * 1024)).toFixed(2);
    return VideoProducerOutputSchema.parse({
      mode: 'ffmpeg_rendered',
      videoPath: rendered.stored.urlPath,
      durationSec: rendered.durationSec,
      width: rendered.width,
      height: rendered.height,
      scenes: rendered.scenes,
      note: input.feedback
        ? `Re-rendered MP4 (${rendered.width}x${rendered.height} ${rendered.videoCodec}/${rendered.audioCodec}, ${sizeMb}MB) per feedback`
        : `Rendered MP4 (${rendered.width}x${rendered.height} ${rendered.videoCodec}/${rendered.audioCodec}, ${sizeMb}MB)`,
    });
  }
}
