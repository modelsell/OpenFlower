import { Controller, Post, Body, Req, UseGuards, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/auth/jwtAuth.guard';
import { CanvasProjectService } from './canvasProject.service';
import { CreateCanvasProjectDto, UpdateCanvasProjectDto, MoveCanvasDto } from './dto/canvasProject.dto';

@ApiTags('Canvas Project')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('canvas/project')
export class CanvasProjectController {
  constructor(private readonly service: CanvasProjectService) {}

  @Post('create')
  async create(@Body() dto: CreateCanvasProjectDto, @Req() req) {
    return await this.service.create(req.user.id, dto);
  }

  @Get('list')
  async list(@Query('teamId') teamId: number, @Req() req) {
    return await this.service.list(req.user.id, teamId);
  }

  @Post('update')
  async update(@Body() dto: UpdateCanvasProjectDto, @Req() req) {
    return await this.service.update(req.user.id, dto);
  }

  @Post('delete')
  async delete(@Body('id') id: number, @Req() req) {
    return await this.service.delete(req.user.id, id);
  }

  @Post('move')
  async moveCanvas(@Body() dto: MoveCanvasDto, @Req() req) {
    return await this.service.moveCanvas(req.user.id, dto.canvasId, dto.canvasProjectId);
  }
}
