import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { parseWithZod } from '../common/zod-validation';
import {
  ApproveReplySchema,
  SyncCommentsSchema,
  UpdateDraftSchema,
} from './engage.schemas';
import { EngageService } from './engage.service';

@Controller('engage')
export class EngageController {
  constructor(private readonly engageService: EngageService) {}

  @Get('comments')
  list(@Query('companyId') companyId?: string) {
    if (!companyId?.trim()) {
      throw new BadRequestException('companyId query parameter is required');
    }
    return this.engageService.listComments(companyId.trim());
  }

  @Post('sync')
  sync(@Body() body: unknown) {
    const dto = parseWithZod(SyncCommentsSchema, body);
    return this.engageService.syncAndDraftComments(dto.companyId);
  }

  @Put('comments/:id')
  updateDraft(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(UpdateDraftSchema, body);
    return this.engageService.updateDraft(id, dto.draftReply);
  }

  @Post('comments/:id/approve')
  approve(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(ApproveReplySchema, body || {});
    return this.engageService.approveAndSend(id, dto.draftReply);
  }

  @Post('comments/:id/ignore')
  ignore(@Param('id') id: string) {
    return this.engageService.ignoreComment(id);
  }

  @Delete('comments/:id')
  remove(@Param('id') id: string) {
    return this.engageService.deleteComment(id);
  }
}
