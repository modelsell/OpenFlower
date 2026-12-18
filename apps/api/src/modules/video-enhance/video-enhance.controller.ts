import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Request } from 'express';
import { VideoEnhanceService } from './video-enhance.service';
import { VideoEnhanceDto } from './dto/video-enhance.dto';

@ApiTags('videoEnhance')
@Controller('videoEnhance')
@UseGuards(AuthGuard('jwt'))
export class VideoEnhanceController {
  constructor(private readonly videoEnhanceService: VideoEnhanceService) {}

  @Post('superResolve')
  @ApiOperation({ summary: '视频超分辨（高清）' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  superResolve(@Req() req: Request, @Body() body: VideoEnhanceDto & { canvasId?: string }) {
    return this.videoEnhanceService.superResolve(req, body);
  }

  @Get('result')
  @ApiOperation({ summary: '查询视频高清结果' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getResult(@Req() req: Request, @Query('id') id: string) {
    return this.videoEnhanceService.getResult(Number(req.user.id), id);
  }
}
