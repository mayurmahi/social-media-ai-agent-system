import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { PipelineRunnerService } from './pipeline-runner.service';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

@Module({
  imports: [AgentsModule],
  controllers: [PostsController],
  providers: [PostsService, PipelineRunnerService],
  exports: [PostsService, PipelineRunnerService],
})
export class OrchestratorModule {}
