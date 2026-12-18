import { Controller, Post, Body, Get, Query, UseGuards, Req, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { MjBatchService } from './mj-batch.service';
import { CreateBatchTaskDto } from './dto/create-batch-task.dto';

@ApiTags('批量绘图')
@Controller('mj-batch')
export class MjBatchController {
  constructor(private readonly mjBatchService: MjBatchService) {}

  @Post('create')
  @ApiOperation({ summary: '创建批量任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createBatchTask(@Req() req, @Body() dto: CreateBatchTaskDto) {
    return await this.mjBatchService.createBatchTask(req.user.id, dto, req);
  }

  @Get('detail')
  @ApiOperation({ summary: '获取任务详情' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getBatchTaskDetail(@Req() req, @Query('taskId') taskId: number) {
    return await this.mjBatchService.getBatchTaskDetail(Number(taskId), Number(req.user.id));
  }

  @Get('list')
  @ApiOperation({ summary: '获取任务列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getBatchTaskList(@Req() req, @Query('page') page: number, @Query('size') size: number) {
    return await this.mjBatchService.getBatchTaskList(req.user.id, page, size);
  }

  @Post('cancel')
  @ApiOperation({ summary: '取消批量任务' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async cancelBatchTask(@Req() req, @Body('taskId') taskId: number) {
    return await this.mjBatchService.cancelBatchTask(req.user.id, taskId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/download')
  async downloadBatchTask(@Req() req, @Param('id') id: number) {
    return this.mjBatchService.downloadBatchTask(Number(id), Number(req.user.id));
  }

  @UseGuards(JwtAuthGuard)
  @Post('process-images/:taskId')
  async processTaskImages(@Req() req, @Param('taskId') taskId: number) {
    return this.mjBatchService.processCompletedImages(Number(taskId), Number(req.user.id));
  }
}
