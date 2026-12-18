import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { SocialTaskService } from './socialTask.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { SubmitSocialTaskDto } from './dto/submitSocialTask.dto';
import { Request } from 'express';

@ApiTags('social-task')
@Controller('social-task')
export class SocialTaskController {
  constructor(private readonly socialTaskService: SocialTaskService) {}

  @Post('submit')
  @ApiOperation({ summary: '提交社交任务链接' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async submitTask(@Req() req: Request, @Body() body: SubmitSocialTaskDto) {
    return await this.socialTaskService.submitTask(req, body.link);
  }

  @Get('status')
  @ApiOperation({ summary: '获取用户任务状态' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getTaskStatus(@Req() req: Request) {
    return await this.socialTaskService.getUserTaskStatus(req);
  }
}
