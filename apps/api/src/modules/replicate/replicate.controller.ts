import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Body, Controller, Delete, Get, HttpException, HttpStatus, Logger, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Request, Response } from 'express';

import { replicateService } from './service/relicate.service';
import { type EcommerceddDto, type GetListDto } from './dto/relicate.dto';

import { GlobalConfigService } from '../globalConfig/globalConfig.service';
import { UserBalanceService } from '../userBalance/userBalance.service';
import RelicateUtils from './common/utils';

@ApiTags('replicate')
@Controller('replicate')
export class replicateController {
  constructor(
    private readonly replicateService: replicateService,
    private readonly globalConfigService: GlobalConfigService,
    private readonly userBalanceService: UserBalanceService,
  ) {}

  @Get('list')
  @ApiOperation({ summary: '获取列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async list(@Query() query: GetListDto, @Req() req: Request) {
    const res = await this.replicateService.list(query, req.user.id);
    return res;
  }

  @Delete('del')
  @ApiOperation({ summary: '删除' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async del(@Query('id') id: number, @Req() req: Request) {
    const res = await this.replicateService.del(id, req.user.id);
    return res;
  }

  @Delete('adminDel')
  @ApiOperation({ summary: '删除' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async adminDel(@Query('id') id: number) {
    const res = await this.replicateService.del(id);
    return res;
  }

  @Get('adminList')
  @ApiOperation({ summary: '获取列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async adminList(@Query() query: GetListDto) {
    const res = await this.replicateService.list(query);
    return res;
  }
}
