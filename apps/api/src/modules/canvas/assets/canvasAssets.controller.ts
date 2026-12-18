import { Controller, Get, Post, Delete, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CanvasAssetsService } from './canvasAssets.service';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { CreateAssetDto } from './dto/create-asset.dto';
import { QueryMyAssetsDto, QueryPublicAssetsDto, QueryRecentAssetsDto, QueryTeamAssetsDto } from './dto/query-asset.dto';
import { UpdateAssetDto } from './dto/update-asset.dto';
import { Request } from 'express';

@ApiTags('canvas-assets')
@Controller('canvas/assets')
export class CanvasAssetsController {
  constructor(private readonly service: CanvasAssetsService) {}

  @Get('recent')
  @ApiOperation({ summary: '最近使用资产列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  recent(@Req() req: Request, @Query() query: QueryRecentAssetsDto) {
    return this.service.listRecent(req, query);
  }

  @Get('my')
  @ApiOperation({ summary: '我的资产列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  my(@Req() req: Request, @Query() query: QueryMyAssetsDto) {
    return this.service.listMy(req, query);
  }

  @Get('public')
  @ApiOperation({ summary: '公共资产列表' })
  public(@Query() query: QueryPublicAssetsDto) {
    return this.service.listPublic(query);
  }

  @Get('team')
  @ApiOperation({ summary: '团队资产列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  team(@Req() req: Request, @Query() query: QueryTeamAssetsDto) {
    return this.service.listTeam(req, query);
  }

  @Post()
  @ApiOperation({ summary: '新增资产' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Req() req: Request, @Body() body: CreateAssetDto) {
    return this.service.create(req, body);
  }

  @Post(':id/use')
  @ApiOperation({ summary: '标记资产最近使用' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  markUsed(@Req() req: Request, @Param('id') id: number) {
    return this.service.markUsed(req, Number(id));
  }

  @Post(':id')
  @ApiOperation({ summary: '更新资产' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Req() req: Request, @Param('id') id: number, @Body() body: UpdateAssetDto) {
    return this.service.update(req, Number(id), body);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除资产' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Req() req: Request, @Param('id') id: number) {
    return this.service.remove(req, Number(id));
  }
}
