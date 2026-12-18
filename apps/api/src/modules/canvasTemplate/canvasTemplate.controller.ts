import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { CanvasTemplateService } from './canvasTemplate.service';
import {
  SetTemplateDto,
  UseTemplateDto,
  CaptureFromCanvasDto,
  ListAdminDto,
} from './dto/canvasTemplate.dto';

@ApiTags('canvas-template')
@Controller('canvas-template')
export class CanvasTemplateController {
  constructor(private readonly service: CanvasTemplateService) {}

  @Post('list')
  @ApiOperation({ summary: '用户端模板列表(已上架)' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  list() {
    return this.service.list();
  }

  @Post('detail')
  @ApiOperation({ summary: '用户端模板详情(含画布内容,供预览页使用)' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  detail(@Body() body: { templateId: number }) {
    return this.service.detail(body);
  }

  @Post('use')
  @ApiOperation({ summary: '使用模板:克隆为新画布' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  use(@Req() req: Request, @Body() body: UseTemplateDto) {
    return this.service.use(req, body);
  }

  @Post('submit')
  @ApiOperation({ summary: '用户端:从当前画布发布为模板草稿(待运营上架)' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  submit(@Req() req: Request, @Body() body: SetTemplateDto & { sourceCanvasId: string }) {
    return this.service.submit(req, body);
  }

  @Post('admin/capture')
  @ApiOperation({ summary: '管理端:从已有画布抓取 content/snapshotUrl' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  captureFromCanvas(@Body() body: CaptureFromCanvasDto) {
    return this.service.captureFromCanvas(body);
  }

  @Post('admin/list')
  @ApiOperation({ summary: '管理端:模板列表(含下架)' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  listAdmin(@Body() body: ListAdminDto) {
    return this.service.listAdmin(body);
  }

  @Post('admin/set')
  @ApiOperation({ summary: '管理端:新增或更新模板' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  setTemplate(@Body() body: SetTemplateDto) {
    return this.service.setTemplate(body);
  }

  @Post('admin/del')
  @ApiOperation({ summary: '管理端:删除模板' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  delTemplate(@Body() body: { id: number }) {
    return this.service.delTemplate(body);
  }

  @Post('admin/toggle-status')
  @ApiOperation({ summary: '管理端:仅切换模板上下架状态' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  toggleStatus(@Body() body: { id: number; status: number }) {
    return this.service.toggleStatus(body);
  }

  @Post('admin/export')
  @ApiOperation({ summary: '管理端:导出全部模板(用于跨服务器同步)' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  exportAll() {
    return this.service.exportAll();
  }

  @Post('admin/import')
  @ApiOperation({ summary: '管理端:批量导入模板(按 templateUid upsert)' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  importBatch(@Body() body: { list: any[]; overwrite?: boolean }) {
    return this.service.importBatch(body);
  }
}
