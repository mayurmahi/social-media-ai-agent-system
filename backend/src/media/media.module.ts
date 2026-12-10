import { Global, Module } from '@nestjs/common';
import { DriveService } from './drive.service';
import { FfmpegVideoService } from './ffmpeg-video.service';
import { MediaController } from './media.controller';
import { LocalStorageService, StorageService } from './storage.service';

@Global()
@Module({
  controllers: [MediaController],
  providers: [
    {
      provide: StorageService,
      useClass: LocalStorageService,
    },
    DriveService,
    FfmpegVideoService,
  ],
  exports: [StorageService, DriveService, FfmpegVideoService],
})
export class MediaModule {}
