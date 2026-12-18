import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { QueueService } from './queue.service';
import { Body, Controller, Get, HttpException, HttpStatus, Logger, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { MjDrawDto } from './dto/mjDraw.dto';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Request } from 'express';
import axios, { AxiosRequestConfig } from 'axios';
import { removeSpecialCharacters } from '@/common/utils';
import { lumaVideoAddDto } from '../lumaVideo/dto/lumaVideo.dto';
import type { EcommerceddDto, ReplicateDto } from '../replicate/dto/relicate.dto';
import { addModelingDto } from '../modeling/dto/modeling.dto';

@ApiTags('Queue')
@Controller('queue')
export class QueueController {
  constructor(private readonly queueService: QueueService) {}

  @Post('addMjDrawQueue')
  @ApiOperation({ summary: '提交绘制图片任务' })
  @ApiParam({ name: 'type', description: '通道类型，快速、普通', required: true, example: 'relax,fast' })
  @ApiParam({ name: 'extraParam', description: 'prompt附带参数，可填空', required: true })
  @ApiParam({ name: 'prompt', description: '提示词', required: true })
  @ApiParam({ name: 'imgUrl', description: '图生图的图片链接', required: false })
  @ApiParam({
    name: 'action',
    description: '图片的操作,operation值为action时必传',
    required: false,
    example: 'MJ::JOB::upsample_v6_2x_subtle::1::00000000-0000-4000-8000-000000000001::SOLO',
  })
  @ApiParam({ name: 'taskId', description: '图片操作的任务id,operation值为action时必传，值为图片的message_id', required: false })
  @ApiParam({ name: 'operation', description: '执行动作类型，图片操作值为action，混图为blend，生成新图可不传', required: true, example: 'action' })
  @ApiParam({ name: 'base64Array', description: '混图的图片数组', required: false })
  @ApiParam({ name: 'chinese_prompt', description: '翻译前的中文提示词', required: false })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async mjDraw(@Body() body: MjDrawDto, @Req() req: Request) {
    if (!body.model) {
      throw new HttpException('model参数错误', HttpStatus.BAD_REQUEST);
    }
    return await this.queueService.addMjDrawQueue(body, req);
  }

  // 查询任务队列
  @Get('getQueue')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '查询任务队列' })
  async getQueue() {
    return await this.queueService.getQueue();
  }

  @Post('addSunoQueue')
  @ApiOperation({ summary: '提交音乐生成任务' })
  @ApiParam({ name: 'prompt', description: '提示词 歌词', required: true })
  @ApiParam({ name: 'category', description: '风格', required: true })
  @ApiParam({ name: 'title', description: '歌名', required: true })
  @ApiParam({ name: 'mv', description: 'mv参数，支持chirp-bluejay等值', required: false })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async suno(@Body() body, @Req() req: Request) {
    return await this.queueService.addSunoQueue(body, req);
  }

  @Post('addLumaVideoQueue')
  @ApiOperation({ summary: '提交视频生成任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async addLumaVideoQueue(@Body() body: lumaVideoAddDto, @Req() req: Request) {
    if (!body.model) {
      throw new HttpException('model参数错误', HttpStatus.BAD_REQUEST);
    }
    if (!body.cnPrompt || !body.enPrompt) {
      throw new HttpException('cnPrompt或enPrompt参数错误', HttpStatus.BAD_REQUEST);
    }
    return await this.queueService.addLumaVideoQueue(body, req);
  }

  @Post('addEcommerce')
  @ApiOperation({ summary: '提交试衣任务' })
  @ApiParam({ name: 'face_image', description: 'face_image', required: true })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async addEcommerce(@Body() body: EcommerceddDto, @Req() req: Request) {
    return await this.queueService.addEcommerce(body, req);
  }

  @Post('addRealisticoutpainter')
  @ApiOperation({ summary: '提交背景扩图任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async addRealisticoutpainter(@Body() body: ReplicateDto, @Req() req: Request) {
    return await this.queueService.addRealisticoutpainter(body, req);
  }

  @Post('addRealistic')
  @ApiOperation({ summary: '提交背景替换任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async addRealistic(@Body() body: ReplicateDto, @Req() req: Request) {
    return await this.queueService.addRealistic(body, req);
  }

  @Post('addModelingTask')
  @ApiOperation({ summary: '提交生成建模任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async addModelingTask(@Body() body: addModelingDto, @Req() req: Request) {
    return await this.queueService.addModelingTask(body, req);
  }
}
