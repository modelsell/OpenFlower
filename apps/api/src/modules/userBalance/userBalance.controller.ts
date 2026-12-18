import { Controller, Get, HttpException, HttpStatus, Logger, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { UserBalanceService } from './userBalance.service';
import { SuperAuthGuard } from '@/common/auth/superAuth.guard';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { EntitySchemaEmbeddedError } from 'typeorm/entity-schema/EntitySchemaEmbeddedError';

@ApiTags('balance')
@Controller('balance')
export class UserBalanceController {
  constructor(private userBalanceService: UserBalanceService) { }

  @Get('rechargeLog')
  @ApiOperation({ summary: '获取个人充值记录' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getRechargeLog(@Req() req: Request, @Query() params: any) {
    return this.userBalanceService.getRechargeLog(req, params);
  }

  @Get('usageLog')
  @ApiOperation({ summary: '获取个人算力使用记录' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getUsageLog(@Req() req: Request, @Query() params: any) {
    return this.userBalanceService.getUsageLog(req, params);
  }

  @Get('usageSummary')
  @ApiOperation({ summary: '获取个人算力使用汇总 (按项目/画布/操作人)' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getUsageSummary(@Req() req: Request, @Query() params: any) {
    return this.userBalanceService.getUsageSummary(req, params);
  }

  @Get('exportUsageLog')
  @ApiOperation({ summary: '导出个人算力使用记录' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async exportUsageLog(@Req() req: Request, @Query() params: any) {
    const rows = await this.userBalanceService.exportUsageLog(req, params);
    return { rows };
  }

  @Get('accountLog')
  @ApiOperation({ summary: '获取所有人账户记录' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async getAccountLog(@Req() req: Request, @Query() params: any) {
    return this.userBalanceService.getAccountLog(req, params);
  }

  @Get('adminUsageLog')
  @ApiOperation({ summary: '管理端获取算力使用记录' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async getAdminUsageLog(@Req() req: Request, @Query() params: any) {
    return this.userBalanceService.getAdminUsageLog(req, params);
  }

  @Get('query')
  @ApiOperation({ summary: '获取个人余额信息' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getBalance(@Req() req: Request) {
    return this.userBalanceService.queryUserBalance(req.user.id);
  }

  // @Post('test')
  // @ApiOperation({ summary: '升级V1.5 数据迁移job' })
  // async test(@Body() body: TestDto) {
  //   return this.userBalanceService.addBalanceToOrder(body);
  // }

  @Post('upgradeBalance')
  @ApiOperation({ summary: '升级V1.5 数据迁移job' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async upgradeBalance() {
    return this.userBalanceService.upgradeBalance();
  }

  @Post('backfillCanvasId')
  @ApiOperation({ summary: '历史数据回填：从 remark 解析画布名，补全 balance_log.canvasId' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  async backfillCanvasId() {
    return this.userBalanceService.backfillCanvasId();
  }

  // @Post('deductFromBalance')
  // @ApiOperation({ summary: '扣减余额', description: '请求该接口需要登陆' })
  // @ApiParam({ name: 'amount', required: true, description: '消耗的绘画次数' })
  // @ApiParam({ name: 'UseAmount', required: true, description: '消耗的token' })
  // @UseGuards(JwtAuthGuard)
  // @ApiBearerAuth()
  // async deductFromBalance(@Req() req: Request) {
  //   try {
  //     const { id: userId } = req.user;
  //     const { amount, UseAmount } = req.body;
  //     await this.userBalanceService.deductFromBalance(userId, 'mjDraw', amount, UseAmount);
  //     return 1;
  //   } catch (error) {
  //     Logger.log('error', error);
  //     throw new HttpException('扣减失败', HttpStatus.BAD_REQUEST);
  //   }
  // }

}
