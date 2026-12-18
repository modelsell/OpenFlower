import { PrivateAudioLinks } from './privateMedia';
import { UseInterceptors } from '@nestjs/common';
import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { AudioMusicService } from './audioMusic.service';

@ApiTags('audio')
@UseInterceptors(PrivateAudioLinks)
@Controller('audio/music-tools')
export class AudioMusicController {
  constructor(private readonly service: AudioMusicService) {}

  @Get('catalog')
  catalog() { return this.service.catalog(); }

  @Post('submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  submit(@Req() req: Request, @Body() body: any) { return this.service.submit(req, body); }

  @Get('tasks/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  task(@Req() req: Request, @Param('id') id: string) { return this.service.task(req, Number(id)); }
}
