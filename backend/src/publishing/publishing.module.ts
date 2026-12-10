import { Global, Module } from '@nestjs/common';
import { SocialController } from './social.controller';
import { SocialPublisher } from './social-publisher.interface';
import { ZernioPublisher } from './zernio-publisher.service';

@Global()
@Module({
  controllers: [SocialController],
  providers: [
    ZernioPublisher,
    {
      provide: SocialPublisher,
      useExisting: ZernioPublisher,
    },
  ],
  exports: [SocialPublisher, ZernioPublisher],
})
export class PublishingModule {}
