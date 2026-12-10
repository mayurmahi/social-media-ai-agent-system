import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { parseWithZod } from '../common/zod-validation';
import { AutofillService } from './autofill.service';
import { DriveImportSchema, UpsertCompanySchema } from './companies.schemas';
import { CompaniesService, UploadedFilePayload } from './companies.service';

@Controller('companies')
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private readonly autofillService: AutofillService,
  ) {}

  @Post('autofill')
  autofill(@Body() body: unknown) {
    const { website } = (body || {}) as { website?: unknown };
    return this.autofillService.scan(typeof website === 'string' ? website : '');
  }

  @Get()
  list() {
    return this.companiesService.list();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.companiesService.findOne(id);
  }

  @Post()
  create(@Body() body: unknown) {
    const dto = parseWithZod(UpsertCompanySchema, body);
    return this.companiesService.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(UpsertCompanySchema, body);
    return this.companiesService.update(id, dto);
  }

  @Post(':id/assets')
  @UseInterceptors(
    FilesInterceptor('files', 15, {
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  uploadAssets(
    @Param('id') id: string,
    @Query('type') type: string | undefined,
    @UploadedFiles() files: UploadedFilePayload[],
  ) {
    return this.companiesService.uploadAssets(id, type, files || []);
  }

  @Post(':id/drive-import')
  importDrive(@Param('id') id: string, @Body() body: unknown) {
    const dto = parseWithZod(DriveImportSchema, body);
    return this.companiesService.importDriveFolder(id, dto.driveLink);
  }

  @Delete(':id/assets/:assetId')
  deleteAsset(
    @Param('id') id: string,
    @Param('assetId') assetId: string,
  ) {
    return this.companiesService.deleteAsset(id, assetId);
  }
}
