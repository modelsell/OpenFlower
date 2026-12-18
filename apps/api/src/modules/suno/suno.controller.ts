import { Body, Controller, Get, Post, Query, Req, Res, UseGuards, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SunoService } from '@/modules/suno/suno.service';
import { SunoEntity } from '@/modules/suno/suno.entity';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Request } from 'express';
import { sunoDto } from '@/modules/suno/dto/sunoDto.dto';
import { MediaTaskProgressService } from '../canvas/mediaTaskProgress.service';
import { JwtAuthGuard, SessionOnlyAuthGuard } from '@/common/auth/jwtAuth.guard';
import { GetListDto } from '@/modules/midjourney/dto/getList.dto';
import { SuperAuthGuard } from '@/common/auth/superAuth.guard';
import { Response } from 'express';

import { SunoMoodService } from './service/sunoMood.service';
import { SunoStyleService } from './service/sunoStyle.service';

@ApiTags('suno')
@Controller('suno')
export class SunoController {
  constructor(
    private readonly sunoService: SunoService,
    private readonly sunoMoodService: SunoMoodService,
    private readonly sunoStyleService: SunoStyleService,
    private readonly progress: MediaTaskProgressService,
  ) {}

  @Get('getSunoList')
  @ApiOperation({ summary: '获取歌曲列表' })
  @ApiParam({ name: 'page', description: '页数' })
  @ApiParam({ name: 'size', description: '每页数量' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getSunoList(@Req() req: Request, @Query() params: any) {
    return this.sunoService.getSunoList(req, params);
  }

  @Get('getSunoDetail')
  @ApiOperation({ summary: '获取歌曲详情' })
  @ApiParam({ name: 'id', description: 'suno任务id' })
  @ApiResponse({ type: sunoDto, isArray: true })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getSunoDetail(@Req() req: Request, @Query() params: any) {
    const task = await this.sunoService.getProgressTask(Number(params.id));
    if (!(task?.status === 3 && (task.rec === 1 || task.type === 1))) {
      await this.progress.requireReader(req.user.id, task);
    }
    return task;
  }

  @Get('deleteSuno')
  @ApiOperation({ summary: '删除歌曲' })
  @ApiParam({ name: 'id', description: 'suno任务id' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  deleteSuno(@Req() req: Request, @Query() params: any) {
    return this.sunoService.deleteSuno(req, params);
  }

  @Get('getTaskStatus')
  @ApiOperation({ summary: '查询是否存在未完成歌曲' })
  @ApiResponse({ type: sunoDto, isArray: true })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getTaskStatus(@Req() req: Request, @Query() params: any) {
    return this.sunoService.getTaskStatus(req, params);
  }

  @Get('AdminSunoList')
  @ApiOperation({ summary: '管理端获取音乐列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async getAdminDrawList(@Req() req: Request, @Query() params: GetListDto) {
    return await this.sunoService.getAdminSunoList(req, params);
  }

  @Get('sunoSearch')
  @ApiOperation({ summary: '管理端获取音乐列表' })
  async sunoSearch(@Req() req: Request, @Query() params: any) {
    return await this.sunoService.sunoSearch(req, params);
  }

  @Get('sonoByCategory')
  @ApiOperation({ summary: '管理端获取音乐列表' })
  async sonoByCategory(@Req() req: Request, @Query() params: any) {
    return await this.sunoService.sonoByCategory(req, params);
  }

  @Post('rec')
  @ApiOperation({ summary: '推荐音乐' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async recDraw(@Body() params: any) {
    return await this.sunoService.recSuno(params);
  }

  @Post('del')
  @ApiOperation({ summary: '删除log' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async delLog(@Req() req: Request, @Body() body: any) {
    return await this.sunoService.delLog(req, body);
  }

  @Post('test')
  @ApiOperation({ summary: '删除log' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async test(@Req() req: Request, @Body() body: any) {
    // return await this.sunoService.test();
  }

  @Get('classifys')
  @ApiOperation({ summary: '获取分类' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async classifys(@Req() req: Request, @Body() body: any) {
    return {
      moods: await this.sunoMoodService.getMoodList(),
      styles: await this.sunoStyleService.getStyleList(),
    };
  }

  @Get('stream/:id')
  @UseGuards(SessionOnlyAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'SSE单音乐任务进度推送' })
  async stream(@Param('id') id: string, @Res() res: Response, @Req() req: Request) {
    return this.progress.stream(req, res, Number(id), () => this.sunoService.getProgressTask(Number(id)), async (task) => {
      if (task.status === 4 || task.status === 5) return { state: 'failed', message: task.status === 5 ? 'timeout' : 'failed' };
      const rows = task.jobId ? await this.sunoService.getJobClips(task) : [task];
      const songs = rows.filter(row => !!row.musicUrl);
      if (task.status === 3 && (songs.length >= 2 || (!task.jobId && songs.length))) {
        return { state: 'completed', musicUrls: songs.map(row => row.musicUrl),
          imageUrls: songs.map(row => row.imageUrl).filter(Boolean), progress: '100%' };
      }
      let progress = task.status === 1 ? '0%' : Math.min(100, songs.length * 50) + '%';
      if ((task.status === 1 || task.status === 2) && task.sunoId && task.userId === req.user.id) {
        try {
          const result = await this.sunoService.getMessage(task.sunoId, {});
          progress = result?.data?.progress || progress;
        } catch {}
      }
      return { state: 'processing', progress };
    }, 3000);
  }
}
