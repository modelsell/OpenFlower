import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { TaskCancelService } from './taskCancel.service';
import { Request } from 'express';

@ApiTags('task')
@Controller('task')
@UseGuards(AuthGuard('jwt'))
export class TaskCancelController {
  constructor(private readonly svc: TaskCancelService) {}

  @Post('cancel')
  @ApiOperation({ summary: '取消任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async cancel(@Req() req: Request, @Body() body: { category: 'image' | 'video' | 'music' | 'process' | 'pic'; id: number }) {
    return await this.svc.cancel(req.user.id, body.category, Number(body.id));
  }

  @Post('delete')
  @ApiOperation({ summary: '删除任务(软删除或标记删除)' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async delete(@Req() req: Request, @Body() body: { category: 'image' | 'video' | 'music' | 'process' | 'pic'; id: number }) {
    return await this.svc.delete(req.user.id, body.category, Number(body.id));
  }
}
