import { Injectable, Optional } from '@nestjs/common';
import {
  PublisherInput,
  PublisherInputSchema,
  PublisherOutput,
  PublisherOutputSchema,
} from './agent.schemas';
import { SocialPublisher } from '../publishing/social-publisher.interface';

@Injectable()
export class PublisherAgent {
  readonly name = 'Publisher';

  constructor(
    @Optional() private readonly socialPublisher?: SocialPublisher,
  ) {}

  async run(rawInput: PublisherInput): Promise<PublisherOutput> {
    const input = PublisherInputSchema.parse(rawInput);

    if (!this.socialPublisher) {
      return PublisherOutputSchema.parse({
        mode: 'step3_stub',
        readyPlatforms: input.connectedPlatforms,
        externalPostId: null,
        publishedUrls: {},
        message:
          input.connectedPlatforms.length > 0
            ? `Queued for ${input.connectedPlatforms.join(', ')} (SocialPublisher offline in test).`
            : 'No social publisher configured in test mode.',
      });
    }

    const published = await this.socialPublisher.publish(input.companyId, {
      postId: input.postId,
      topic: input.topic ?? null,
      title: input.copy.title,
      captions: input.copy.captions,
      videoPath: input.videoPath,
      scheduledFor: input.scheduledFor ?? null,
      timezone: 'Asia/Kolkata',
    });

    return PublisherOutputSchema.parse(published);
  }
}
