import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { parseWithZod } from '../common/zod-validation';
import {
  ApprovePostSchema,
  GeneratePostSchema,
  RejectPostSchema,
  UpdateCaptionsSchema,
} from './posts.schemas';
import { PostsService } from './posts.service';

function requireCompany(companyId?: string): string {
  if (!companyId) throw new BadRequestException('companyId is required');
  return companyId;
}

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post('generate')
  generate(@Body() body: unknown) {
    const dto = parseWithZod(GeneratePostSchema, body);
    return this.postsService.generatePost(dto);
  }

  @Get()
  list(@Query('companyId') companyId?: string) {
    return this.postsService.listPosts(companyId);
  }

  @Get('calendar')
  calendar(@Query('companyId') companyId?: string) {
    return this.postsService.calendar(requireCompany(companyId));
  }

  @Get('analytics')
  analytics(@Query('companyId') companyId?: string) {
    return this.postsService.analytics(requireCompany(companyId));
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.postsService.getPost(id);
  }

  @Put(':id/captions')
  updateCaptions(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(UpdateCaptionsSchema, body);
    return this.postsService.updateCaptions(id, dto);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(ApprovePostSchema, body || {});
    return this.postsService.approvePost(id, dto);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(RejectPostSchema, body);
    return this.postsService.rejectPost(id, dto);
  }

  @Post(':id/retry')
  retry(@Param('id') id: string) {
    return this.postsService.retryPost(id);
  }
}
