import { StatisticService } from './statistic.service';
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { QueryStatisticDto, QueryRevenueDto, QueryTaskFailuresDto } from './dto/queryStatisticDto.dto';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';

@ApiTags('statistic')
@Controller('statistic')
export class StatisticController {
  constructor(private readonly statisticService: StatisticService) { }

  @Get('base')
  @ApiOperation({ summary: '获取基础统计数据（今日 vs 总计，旧契约）' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getBaseStatistic() {
    return this.statisticService.getBaseStatistic();
  }

  @Get('chatStatistic')
  @ApiOperation({ summary: '获取聊天绘画视频趋势（支持 days 或 startDate/endDate）' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getChatStatistic(@Query() params: QueryStatisticDto) {
    return this.statisticService.getChatStatistic(params);
  }

  @Get('baiduVisit')
  @ApiOperation({ summary: '获取百度统计数据' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getBaiduStatistics(@Query() params: QueryStatisticDto) {
    return this.statisticService.getBaiduVisit(params);
  }

  /* ===== 方向 A 新增：按日期范围查询 ===== */

  @Get('baseByRange')
  @ApiOperation({ summary: '按日期范围获取基础统计 + 环比上一期' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getBaseStatisticByRange(@Query() params: QueryStatisticDto) {
    return this.statisticService.getBaseStatisticByRange(params);
  }

  @Get('chatByRange')
  @ApiOperation({ summary: '按日期范围获取聊天/绘画/视频趋势 + 环比（复用 chatStatistic）' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getChatByRange(@Query() params: QueryStatisticDto) {
    return this.statisticService.getChatStatistic(params);
  }

  @Get('revenue')
  @ApiOperation({ summary: '按日期范围获取收入统计：日趋势 + 环比 + 总额 + 按套餐/渠道分组' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getRevenue(@Query() params: QueryRevenueDto) {
    return this.statisticService.getRevenueStatistic(params);
  }

  @Get('usage')
  @ApiOperation({ summary: '按日期范围获取积分消耗：消费/退费/净消耗日趋势 + 按类型拆消费' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getUsage(@Query() params: QueryStatisticDto) {
    return this.statisticService.getUsageStatistic(params);
  }

  @Get('taskQuality')
  @ApiOperation({ summary: '按日期范围获取任务质量：各类任务成功率/失败数/失败原因 Top' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getTaskQuality(@Query() params: QueryStatisticDto) {
    return this.statisticService.getTaskQualityStatistic(params);
  }

  @Get('taskFailures')
  @ApiOperation({ summary: '失败任务分页列表（支持按任务类/模型/原因关键字筛选）' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  getTaskFailures(@Query() params: QueryTaskFailuresDto) {
    return this.statisticService.getTaskFailures(params);
  }
}
