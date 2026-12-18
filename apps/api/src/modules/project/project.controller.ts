import { Controller, Get, Post, Query, Body, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Request } from 'express';
import { ProjectService } from './project.service';

@ApiTags('project')
@Controller('project')
export class ProjectController {
  constructor(private readonly service: ProjectService) {}

  @Get('list')
  @ApiOperation({ summary: '项目列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  list(@Req() req: Request, @Query() params: any) {
    return this.service.list(req, params);
  }

  @Get('admin_list')
  @ApiOperation({ summary: '项目列表-管理员' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  admin_list(@Req() req: Request, @Query() params: any) {
    return this.service.list(req, params, true);
  }

  @Post('create')
  @ApiOperation({ summary: '创建项目' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Req() req: Request, @Body() body: any) {
    return this.service.create(req, body);
  }

  @Post('update')
  @ApiOperation({ summary: '更新项目' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Req() req: Request, @Body() body: any) {
    return this.service.update(req, body);
  }

  @Post('delete')
  @ApiOperation({ summary: '删除项目' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  delete(@Req() req: Request, @Body() body: any) {
    return this.service.delete(req, body);
  }
}
