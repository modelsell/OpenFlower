import { Injectable, Controller, Get, Post, Delete, Patch, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Request } from 'express';
import { CanvasCommentsService } from './canvasComments.service';

@Injectable()
class CommentReadGuard extends JwtAuthGuard {
  async canActivate(context) {
    const req = context.switchToHttp().getRequest();
    if (!req.headers.authorization && typeof req.query.share === 'string' && req.query.share.length > 0) return true;
    return super.canActivate(context);
  }
}

@ApiTags('canvas-comments')
@Controller('canvas/comments')
export class CanvasCommentsController {
  constructor(private readonly service: CanvasCommentsService) {}

  @Post('thread')
  @ApiOperation({ summary: '创建评论线程' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createThread(@Req() req: Request, @Body() body: any) {
    return this.service.createThread(req, body);
  }

  @Get('threads')
  @UseGuards(CommentReadGuard)
  @ApiOperation({ summary: '查询评论线程' })
  @ApiBearerAuth()
  listThreads(@Req() req: Request, @Query() params: any) {
    return this.service.listThreads(req, params);
  }

  @Post('thread/:id')
  @ApiOperation({ summary: '更新评论线程' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateThread(@Req() req: Request, @Param('id') id: string, @Body() body: any) {
    return this.service.updateThread(req, id, body);
  }

  @Delete('thread/:id')
  @ApiOperation({ summary: '删除评论线程' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  deleteThread(@Req() req: Request, @Param('id') id: string) {
    return this.service.deleteThread(req, id);
  }

  @Get()
  @UseGuards(CommentReadGuard)
  @ApiOperation({ summary: '查询画布内全部评论' })
  listByCanvas(@Req() req: Request, @Query() params: any) {
    return this.service.listCommentsByCanvas(req, params);
  }

  @Get('thread/:id')
  @UseGuards(CommentReadGuard)
  @ApiOperation({ summary: '查询线程评论' })
  listByThread(@Req() req: Request, @Param('id') id: string) {
    return this.service.listComments(req, id);
  }

  @Post()
  @ApiOperation({ summary: '创建评论' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Req() req: Request, @Body() body: any) {
    return this.service.createComment(req, body);
  }

  @Post(':id')
  @ApiOperation({ summary: '更新评论' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Req() req: Request, @Param('id') id: string, @Body() body: any) {
    return this.service.updateComment(req, id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除评论' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  delete(@Req() req: Request, @Param('id') id: string) {
    return this.service.deleteComment(req, id);
  }
}
