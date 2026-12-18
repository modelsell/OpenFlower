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

import { SunoMoodService } from '../service/sunoMood.service';
import { SunoMoodAddDto as sunoMoodAddDto, SunoMoodUpdateDto as sunoMoodUpdateDto } from '../dto/sunoMood.dto';

@ApiTags('sunoMood')
@Controller('sunoMood')
export class sunoMoodController {
  constructor(private readonly sunoMoodService: SunoMoodService) {}

  @Post('add')
  @ApiOperation({ summary: '添加歌曲' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  add(@Body() body: sunoMoodAddDto) {
    return this.sunoMoodService.addsunoMood(body);
  }

  @Get('list')
  @ApiOperation({ summary: '获取风格列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getList() {
    return this.sunoMoodService.getMoodList();
  }

  @Post('update')
  @ApiOperation({ summary: '更新风格' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  updateOne(@Body() body: sunoMoodUpdateDto) {
    return this.sunoMoodService.UpdatesunoMood(body);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除风格' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  del(@Query('id') id: number) {
    return this.sunoMoodService.del(id);
  }

  @Get('lists')
  @ApiOperation({ summary: '前端获取歌曲列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getClientList() {
    return this.sunoMoodService.getMoodList();
  }
}
