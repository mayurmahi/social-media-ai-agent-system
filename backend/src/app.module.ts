import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { CompaniesModule } from './companies/companies.module';
import { MediaModule } from './media/media.module';
import { AgentsModule } from './agents/agents.module';
import { OrchestratorModule } from './orchestrator/orchestrator.module';
import { PublishingModule } from './publishing/publishing.module';
import { EngageModule } from './engage/engage.module';

import { AutopilotModule } from './autopilot/autopilot.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    CompaniesModule,
    MediaModule,
    AgentsModule,
    OrchestratorModule,
    PublishingModule,
    EngageModule,
    AutopilotModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
