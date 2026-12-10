import { Module } from '@nestjs/common';
import { EngageModule } from '../engage/engage.module';
import { OrchestratorModule } from '../orchestrator/orchestrator.module';
import { AutopilotService } from './autopilot.service';

@Module({
  imports: [OrchestratorModule, EngageModule],
  providers: [AutopilotService],
})
export class AutopilotModule {}
