import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { authorizedAudioFile } from './privateMedia';

@Controller('audio/media')
export class PrivateAudioController {
  @Get(':key')
  stream(@Param('key') key: string, @Query('exp') exp: string, @Query('sig') sig: string, @Res() res: Response) {
    const file = authorizedAudioFile(key, exp, sig);
    res.set({ 'Content-Type': file.type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' });
    return res.sendFile(file.path);
  }
}
