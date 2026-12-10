import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module';
import { AutofillService } from './autofill.service';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';

@Module({
  imports: [AgentsModule],
  controllers: [CompaniesController],
  providers: [CompaniesService, AutofillService],
  exports: [CompaniesService],
})
export class CompaniesModule {}
