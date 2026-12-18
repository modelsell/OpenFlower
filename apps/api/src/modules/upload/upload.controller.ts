import { maxAttachmentBytes, validateMultipartAttachment } from '@/common/utils/attachmentPolicy';
import { UploadService } from './upload.service';
import { Controller, Get, Post, UploadedFile, UseInterceptors, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';

@ApiTags('upload')
@Controller('upload')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('file')
  @ApiOperation({ summary: '上传文件' })
  @UseInterceptors(FileInterceptor('file', { limits: { files: 1, fields: 0, fileSize: maxAttachmentBytes } }))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    validateMultipartAttachment(file);
    return this.uploadService.uploadFile(file);
  }

  @Get('direct/session')
  @ApiOperation({ summary: '获取当前存储服务的浏览器直传会话' })
  async getDirectUploadSession(
    @Query('filename') filename?: string,
    @Query('contentType') contentType?: string,
    @Query('size') size?: string,
    @Query('dir') dir?: string,
    @Query('expire') expire?: string,
  ) {
    return this.uploadService.getDirectUploadSession({
      filename,
      contentType,
      size: Number(size),
      dir,
      expireSeconds: Number(expire || 300),
    });
  }

}
