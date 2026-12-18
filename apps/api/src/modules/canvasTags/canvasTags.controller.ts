import { Controller, Get, Post, Body, Query, UseGuards, Param } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { CanvasTagsService } from './canvasTags.service';

@ApiTags('canvasTags')
@Controller('canvas-tags')
export class CanvasTagsController {
  constructor(private readonly service: CanvasTagsService) {}

  @Get('list')
  @ApiOperation({ summary: '获取标签列表' })
  list(@Query() query: { group?: string }) {
    return this.service.list(query);
  }

  @Get('hot')
  @ApiOperation({ summary: '获取热门标签' })
  getHotTags(@Query('limit') limit?: number) {
    return this.service.getHotTags(limit ? Number(limit) : 20);
  }

  @Get('search')
  @ApiOperation({ summary: '搜索标签' })
  search(@Query('q') q: string, @Query('limit') limit?: number) {
    return this.service.search(q, limit ? Number(limit) : 10);
  }

  // ========== Admin 接口 ==========

  @Get('admin/list')
  @ApiOperation({ summary: '[Admin] 标签列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminList(@Query() query: { page?: number; size?: number; q?: string; group?: string }) {
    return this.service.adminList(query);
  }

  @Post('admin/create')
  @ApiOperation({ summary: '[Admin] 创建标签' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminCreate(@Body() body: { name: string; group?: string; weight?: number; status?: number }) {
    return this.service.adminCreate(body);
  }

  @Post('admin/update')
  @ApiOperation({ summary: '[Admin] 更新标签' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminUpdate(@Body() body: { id: number; name?: string; group?: string; weight?: number; status?: number }) {
    return this.service.adminUpdate(body.id, body);
  }

  @Post('admin/delete')
  @ApiOperation({ summary: '[Admin] 删除标签' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminDelete(@Body() body: { id: number }) {
    return this.service.adminDelete(body.id);
  }
}
