import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Body, Controller, Delete, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ModelingService } from './service/modeling.service';
import { modelingDelDto, modelingFindDto } from './dto/modeling.dto';
import { Request, Response } from 'express';

@ApiTags('modeling')
@Controller('modeling')
export class ModelingController {
  constructor(private readonly modelingService: ModelingService) {}

  @Get('list')
  @ApiOperation({ summary: '查询视频列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async list(@Query() query: modelingFindDto, @Req() req: Request) {
    return await this.modelingService.list(query, query.page, query.pageSize, req);
  }

  @Delete('del')
  @ApiOperation({ summary: '删除视频' })
  @ApiParam({ name: 'id' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async del(@Body() params: modelingDelDto, @Req() req: Request) {
    return await this.modelingService.del(params, req);
  }
}
