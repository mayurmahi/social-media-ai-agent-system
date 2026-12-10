import { Module } from '@nestjs/common';
import { BrandIntakeAgent } from './brand-intake.agent';
import { CopywriterAgent } from './copywriter.agent';
import { EngageAgent } from './engage.agent';
import { GroqClientService } from './groq-client.service';
import { PublisherAgent } from './publisher.agent';
import { QaAgent } from './qa.agent';
import { StrategistAgent } from './strategist.agent';
import { VideoProducerAgent } from './video-producer.agent';

@Module({
  providers: [
    GroqClientService,
    BrandIntakeAgent,
    StrategistAgent,
    CopywriterAgent,
    VideoProducerAgent,
    QaAgent,
    PublisherAgent,
    EngageAgent,
  ],
  exports: [
    GroqClientService,
    BrandIntakeAgent,
    StrategistAgent,
    CopywriterAgent,
    VideoProducerAgent,
    QaAgent,
    PublisherAgent,
    EngageAgent,
  ],
})
export class AgentsModule {}
