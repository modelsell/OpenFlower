import { Body, Controller, Delete, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SunoService } from '@/modules/suno/suno.service';
import { SunoEntity } from '@/modules/suno/suno.entity';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Request } from 'express';
import { sunoDto } from '@/modules/suno/dto/sunoDto.dto';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { GetListDto } from '@/modules/midjourney/dto/getList.dto';
import { SuperAuthGuard } from '@/common/auth/superAuth.guard';

import { SunoStyleService } from '../service/sunoStyle.service';
import type { sunoStyleAddDto, sunoStyleUpdateDto } from '../dto/sunoStyle.dto';

@ApiTags('sunoStyle')
@Controller('sunoStyle')
export class SunoStyleController {
  constructor(private readonly SunoStyleService: SunoStyleService) {}

  @Post('add')
  @ApiOperation({ summary: '添加歌曲' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  addSuno(@Body() body: sunoStyleAddDto) {
    return this.SunoStyleService.addSunoStyle(body);
  }

  @Get('list')
  @ApiOperation({ summary: '获取风格列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getStyleList() {
    return this.SunoStyleService.getStyleList();
  }

  @Post('update')
  @ApiOperation({ summary: '更新风格' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  updateSuno(@Body() body: sunoStyleUpdateDto) {
    return this.SunoStyleService.UpdateSunoStyle(body);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除风格' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  del(@Query('id') id: number) {
    return this.SunoStyleService.del(id);
  }

  @Get('lists')
  @ApiOperation({ summary: '前端获取歌曲列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getClientStyleList() {
    return this.SunoStyleService.getStyleList();
  }
}
