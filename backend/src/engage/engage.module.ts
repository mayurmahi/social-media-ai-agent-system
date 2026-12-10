import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { EngageController } from './engage.controller';
import { EngageService } from './engage.service';

@Module({
  imports: [AgentsModule],
  controllers: [EngageController],
  providers: [EngageService],
  exports: [EngageService],
})
export class EngageModule {}
