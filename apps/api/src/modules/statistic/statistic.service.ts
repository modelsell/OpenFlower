import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from '../user/user.entity';
import { In, Repository } from 'typeorm';
import { ChatLogEntity } from '../chatLog/chatLog.entity';
import { DeductionKey } from '@/common/constants/balance.constant';
import { formatDate } from '@/common/utils/date';
// @ts-ignore
import axios from 'axios';
import { ConfigEntity } from '../globalConfig/config.entity';
import { OrderEntity } from '../order/order.entity';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { MidjourneyActionEnum, MidjourneyStatusEnum } from '@/common/constants/midjourney.constant';
import { lumaVideoEntity } from '../lumaVideo/entity/lumaVideo.entity';
import { CramiPackageEntity } from '../crami/cramiPackage.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';
import { AccountLogEntity } from '../userBalance/accountLog.entity';
import { replicateEntity } from '../replicate/entity/relicate.entity';
import { SunoEntity } from '../suno/suno.entity';
import { ModelingEntity } from '../modeling/entity/modeling.entity';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { parseRange, toHalfOpenBounds, previousRange, dailySeries, RangeInput, ResolvedRange } from './utils/dateRange';
import { TASK_TABLES, getTaskTableMeta, TaskTableMeta } from './utils/taskTables';
import { QueryStatisticDto, QueryRevenueDto, QueryTaskFailuresDto } from './dto/queryStatisticDto.dto';

@Injectable()
export class StatisticService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userEntity: Repository<UserEntity>,
    @InjectRepository(ChatLogEntity)
    private readonly chatLogEntity: Repository<ChatLogEntity>,
    @InjectRepository(ConfigEntity)
    private readonly configEntity: Repository<ConfigEntity>,
    @InjectRepository(OrderEntity)
    private readonly orderEntity: Repository<OrderEntity>,
    @InjectRepository(MidjourneyEntity)
    private readonly midjourneyEntity: Repository<MidjourneyEntity>,
    @InjectRepository(lumaVideoEntity)
    private readonly lumaVideoEntity: Repository<lumaVideoEntity>,
    private readonly redisCacheService: RedisCacheService,
    @InjectRepository(CramiPackageEntity)
    private readonly cramiPackageEntity: Repository<CramiPackageEntity>,
    @InjectRepository(BalanceLogEntity)
    private readonly balanceLogEntity: Repository<BalanceLogEntity>,
    @InjectRepository(AccountLogEntity)
    private readonly accountLogEntity: Repository<AccountLogEntity>,
    @InjectRepository(replicateEntity)
    private readonly replicateEntity: Repository<replicateEntity>,
    @InjectRepository(SunoEntity)
    private readonly sunoEntity: Repository<SunoEntity>,
    @InjectRepository(ModelingEntity)
    private readonly modelingEntity: Repository<ModelingEntity>,
  ) { }

  /* 基础数据统计 */
  async getBaseStatistic() {
    const cacheKey = 'admin:statistic:base';
    const cachedData = await this.redisCacheService.wishGet(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    const userCount = await this.countUsers();
    const newUserCount = await this.countNewUsersToday();
    const chatCount = await this.countChats();
    const newChatCount = await this.countNewChatsToday();
    const drawCount = await this.countDraws();
    const mjTotalCount = await this.countMidjourneys();
    const dellDrawCount = await this.countNewDrawsToday();
    const mjDrawCount = await this.countNewMidhourneysToday();
    const orderCount = await this.countOrders();
    const newOrderCount = await this.countNewOrdersToday();
    const videoCount = await this.countVideos();
    const newVideoCount = await this.countNewVideosToday();
    const res = {
      userCount,
      newUserCount,
      chatCount,
      newChatCount,
      drawCount: drawCount + mjTotalCount,
      newDrawCount: mjDrawCount + dellDrawCount,
      videoCount,
      newVideoCount,
      orderCount,
      newOrderCount,
    };
    /* 缓存10分钟 */
    await this.redisCacheService.wishSet(cacheKey, res, 60 * 10);
    return res;
  }

  /* 聊天/绘画/视频趋势统计。days 模式保持原结构；startDate/endDate 模式增加 previous。 */
  async getChatStatistic(params: QueryStatisticDto): Promise<any> {
    const hasRange = !!(params.startDate && params.endDate);
    if (!hasRange) {
      /* 旧路径：滑动窗口，结构 { date, chat, draw, video }，缓存 key 沿用 */
      const days = params.days ?? 7;
      const cacheKey = `admin:statistic:chat:${days}`;
      const cachedData = await this.redisCacheService.wishGet(cacheKey);
      if (cachedData) return cachedData;
      const range = parseRange({ days });
      const [chat, paint, mj, video] = await Promise.all([
        this.dailyChatLogSeries(DeductionKey.CHAT_TYPE, range),
        this.dailyChatLogSeries(DeductionKey.PAINT_TYPE, range),
        this.dailyMjSeries(range),
        this.dailyVideoSeries(range),
      ]);
      const res = {
        date: dailySeries(range.start, range.end),
        chat,
        draw: paint.map((v, i) => v + mj[i]),
        video,
      };
      await this.redisCacheService.wishSet(cacheKey, res, 60 * 10);
      return res;
    }

    /* 区间路径：含 previous */
    const range = parseRange({ startDate: params.startDate, endDate: params.endDate });
    const cacheKey = `admin:statistic:chat:range:${formatDate(range.start, 'YYYY-MM-DD')}_${formatDate(range.end, 'YYYY-MM-DD')}`;
    const cachedData = await this.redisCacheService.wishGet(cacheKey);
    if (cachedData) return cachedData;
    const prev = previousRange(range);
    const [curChat, curPaint, curMj, curVideo, prevChat, prevPaint, prevMj, prevVideo] = await Promise.all([
      this.dailyChatLogSeries(DeductionKey.CHAT_TYPE, range),
      this.dailyChatLogSeries(DeductionKey.PAINT_TYPE, range),
      this.dailyMjSeries(range),
      this.dailyVideoSeries(range),
      this.dailyChatLogSeries(DeductionKey.CHAT_TYPE, prev),
      this.dailyChatLogSeries(DeductionKey.PAINT_TYPE, prev),
      this.dailyMjSeries(prev),
      this.dailyVideoSeries(prev),
    ]);
    const res = {
      date: dailySeries(range.start, range.end),
      chat: curChat,
      draw: curPaint.map((v, i) => v + curMj[i]),
      video: curVideo,
      previous: {
        chat: prevChat,
        draw: prevPaint.map((v, i) => v + prevMj[i]),
        video: prevVideo,
      },
    };
    await this.redisCacheService.wishSet(cacheKey, res, 60 * 10);
    return res;
  }


  /* 查询百度统计数据 */
  async getBaiduVisit({ days = 7 }) {
    const data = await this.getBaiduStatistics(days);
    return data;
  }

  /* ===== 区间统计能力（方向 A）===== */

  /* 区间内新增用户数 */
  private async countNewUsersByRange(gte: Date, lt: Date): Promise<number> {
    return this.userEntity
      .createQueryBuilder('user')
      .where('user.createdAt >= :gte', { gte })
      .andWhere('user.createdAt < :lt', { lt })
      .getCount();
  }

  /* 区间内某类型 chatlog 数（对话/绘画） */
  private async countChatLogsByRange(type: string, gte: Date, lt: Date): Promise<number> {
    return this.chatLogEntity
      .createQueryBuilder('chatlog')
      .where('chatlog.type = :type', { type })
      .andWhere('chatlog.createdAt >= :gte', { gte })
      .andWhere('chatlog.createdAt < :lt', { lt })
      .getCount();
  }

  /* 区间内 MJ 成功绘画数 */
  private async countMjDrawsByRange(gte: Date, lt: Date): Promise<number> {
    return this.midjourneyEntity
      .createQueryBuilder('midjourney')
      .where('midjourney.status = :status', { status: MidjourneyStatusEnum.DRAWED })
      .andWhere('midjourney.createdAt >= :gte', { gte })
      .andWhere('midjourney.createdAt < :lt', { lt })
      .getCount();
  }

  /* 区间内视频数 */
  private async countVideosByRange(gte: Date, lt: Date): Promise<number> {
    return this.lumaVideoEntity
      .createQueryBuilder('lumaVideo')
      .where('lumaVideo.createdAt >= :gte', { gte })
      .andWhere('lumaVideo.createdAt < :lt', { lt })
      .getCount();
  }

  /* 区间内创建订单数 */
  private async countOrdersByRange(gte: Date, lt: Date): Promise<number> {
    return this.orderEntity
      .createQueryBuilder('order')
      .where('order.createdAt >= :gte', { gte })
      .andWhere('order.createdAt < :lt', { lt })
      .getCount();
  }

  /* 区间内已支付订单数 + 已支付金额（按 paydAt 计入支付时间） */
  private async paidOrderStatsByRange(gte: Date, lt: Date): Promise<{ count: number; revenue: number }> {
    const row = await this.orderEntity
      .createQueryBuilder('order')
      .where('order.status = :status', { status: 1 })
      .andWhere('order.paydAt >= :gte', { gte })
      .andWhere('order.paydAt < :lt', { lt })
      .select('COUNT(*) AS count, SUM(order.total) AS revenue')
      .getRawOne<{ count: string; revenue: string | null }>();
    return { count: Number(row?.count ?? 0), revenue: Number(row?.revenue ?? 0) };
  }

  /* 区间基础快照 */
  private async buildBaseSnapshot(range: ResolvedRange) {
    const { gte, lt } = toHalfOpenBounds(range);
    const [userCount, newChatCount, paintCount, mjCount, newVideoCount, newOrderCount, paid] = await Promise.all([
      this.countNewUsersByRange(gte, lt),
      this.countChatLogsByRange(DeductionKey.CHAT_TYPE, gte, lt),
      this.countChatLogsByRange(DeductionKey.PAINT_TYPE, gte, lt),
      this.countMjDrawsByRange(gte, lt),
      this.countVideosByRange(gte, lt),
      this.countOrdersByRange(gte, lt),
      this.paidOrderStatsByRange(gte, lt),
    ]);
    return {
      userCount,
      newChatCount,
      newDrawCount: paintCount + mjCount,
      newVideoCount,
      newOrderCount,
      paidOrderCount: paid.count,
      paidRevenue: paid.revenue,
    };
  }

  /* 区间内按日分组的 chatlog 计数，返回与 dailySeries 对齐的数值数组 */
  private async dailyChatLogSeries(type: string, range: ResolvedRange): Promise<number[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    const rows = await this.chatLogEntity
      .createQueryBuilder('chatlog')
      .select(`DATE(chatlog.createdAt) as date, COUNT(*) as count`)
      .where('chatlog.type = :type', { type })
      .andWhere('chatlog.createdAt >= :gte', { gte })
      .andWhere('chatlog.createdAt < :lt', { lt })
      .groupBy('date')
      .orderBy('date')
      .getRawMany<{ date: string; count: string }>();
    return this.fillSeries(rows, range);
  }

  private async dailyMjSeries(range: ResolvedRange): Promise<number[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    const rows = await this.midjourneyEntity
      .createQueryBuilder('midjourney')
      .select(`DATE(midjourney.createdAt) as date, COUNT(*) as count`)
      .where('midjourney.status = :status', { status: MidjourneyStatusEnum.DRAWED })
      .andWhere('midjourney.createdAt >= :gte', { gte })
      .andWhere('midjourney.createdAt < :lt', { lt })
      .groupBy('date')
      .orderBy('date')
      .getRawMany<{ date: string; count: string }>();
    return this.fillSeries(rows, range);
  }

  private async dailyVideoSeries(range: ResolvedRange): Promise<number[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    const rows = await this.lumaVideoEntity
      .createQueryBuilder('lumaVideo')
      .select(`DATE(lumaVideo.createdAt) as date, COUNT(*) as count`)
      .where('lumaVideo.createdAt >= :gte', { gte })
      .andWhere('lumaVideo.createdAt < :lt', { lt })
      .groupBy('date')
      .orderBy('date')
      .getRawMany<{ date: string; count: string }>();
    return this.fillSeries(rows, range);
  }

  /* 把 DB 分组结果按日序列对齐补 0 */
  private fillSeries(rows: { date: string; [k: string]: any }[], range: ResolvedRange, valueField = 'count'): number[] {
    const series = dailySeries(range.start, range.end);
    return series.map((label) => {
      const hit = rows.find((r) => formatDate(new Date(r.date), 'M.DD') === label);
      return hit ? Number(hit[valueField] ?? 0) : 0;
    });
  }

  /* 按日期范围的基础统计 + 环比上一期 */
  async getBaseStatisticByRange(input: RangeInput): Promise<any> {
    const range = parseRange(input);
    const key = `admin:statistic:base:range:${formatDate(range.start, 'YYYY-MM-DD')}_${formatDate(range.end, 'YYYY-MM-DD')}`;
    const cached = await this.redisCacheService.wishGet(key);
    if (cached) return cached;

    const prev = previousRange(range);
    const [current, previous] = await Promise.all([
      this.buildBaseSnapshot(range),
      this.buildBaseSnapshot(prev),
    ]);
    const res = { current, previous };
    await this.redisCacheService.wishSet(key, res, 60 * 10);
    return res;
  }

  /* 已支付订单按日的金额序列 */
  private async dailyRevenueSeries(range: ResolvedRange): Promise<number[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    const rows = await this.orderEntity
      .createQueryBuilder('order')
      .select(`DATE(order.paydAt) as date, SUM(order.total) as revenue`)
      .where('order.status = :status', { status: 1 })
      .andWhere('order.paydAt >= :gte', { gte })
      .andWhere('order.paydAt < :lt', { lt })
      .groupBy('date')
      .orderBy('date')
      .getRawMany<{ date: string; revenue: string | null }>();
    const series = dailySeries(range.start, range.end);
    return series.map((label) => {
      const hit = rows.find((r) => formatDate(new Date(r.date), 'M.DD') === label);
      return hit ? Number(hit.revenue ?? 0) : 0;
    });
  }

  /* 区间已支付总金额 */
  private async revenueTotal(gte: Date, lt: Date): Promise<number> {
    const row = await this.orderEntity
      .createQueryBuilder('order')
      .where('order.status = :status', { status: 1 })
      .andWhere('order.paydAt >= :gte', { gte })
      .andWhere('order.paydAt < :lt', { lt })
      .select('SUM(order.total) AS total')
      .getRawOne<{ total: string | null }>();
    return Number(row?.total ?? 0);
  }

  /* 按套餐/渠道分组的区间已支付金额 */
  private async revenueGroups(range: ResolvedRange, groupBy: 'package' | 'channel'): Promise<{ key: string; total: number }[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    if (groupBy === 'channel') {
      const rows = await this.orderEntity
        .createQueryBuilder('order')
        .select(`order.channel AS channelKey, SUM(order.total) AS total`)
        .where('order.status = :status', { status: 1 })
        .andWhere('order.paydAt >= :gte', { gte })
        .andWhere('order.paydAt < :lt', { lt })
        .andWhere('order.channel IS NOT NULL')
        .groupBy('order.channel')
        .orderBy('total', 'DESC')
        .limit(20)
        .getRawMany<{ channelKey: string; total: string | null }>();
      return rows.map((r) => ({ key: r.channelKey || '未知', total: Number(r.total ?? 0) }));
    }
    /* package: 按 goodsId 聚合后用 crami_package.name 回填 */
    const rows = await this.orderEntity
      .createQueryBuilder('order')
      .select(`order.goodsId AS goodsId, SUM(order.total) AS total`)
      .where('order.status = :status', { status: 1 })
      .andWhere('order.paydAt >= :gte', { gte })
      .andWhere('order.paydAt < :lt', { lt })
      .andWhere('order.goodsId IS NOT NULL')
      .groupBy('order.goodsId')
      .orderBy('total', 'DESC')
      .getRawMany<{ goodsId: number; total: string | null }>();
    const ids = rows.map((r) => r.goodsId).filter((id) => id != null);
    const packages = ids.length
      ? await this.cramiPackageEntity.find({ where: { id: In(ids) }, select: { id: true, name: true } })
      : [];
    const nameById = new Map(packages.map((p) => [p.id, p.name]));
    return rows.slice(0, 20).map((r) => ({ key: nameById.get(r.goodsId) || `套餐#${r.goodsId}`, total: Number(r.total ?? 0) }));
  }

  /* 收入统计：按日趋势 + 环比 + 总额 + 分组 */
  async getRevenueStatistic(input: QueryRevenueDto): Promise<any> {
    const range = parseRange(input);
    const groupBy = input.groupBy ?? 'package';
    const key = `admin:statistic:revenue:range:${formatDate(range.start, 'YYYY-MM-DD')}_${formatDate(range.end, 'YYYY-MM-DD')}_${groupBy}`;
    const cached = await this.redisCacheService.wishGet(key);
    if (cached) return cached;

    const prev = previousRange(range);
    const curBounds = toHalfOpenBounds(range);
    const prevBounds = toHalfOpenBounds(prev);
    const [revenue, previousRevenue, total, previousTotal, groups] = await Promise.all([
      this.dailyRevenueSeries(range),
      this.dailyRevenueSeries(prev),
      this.revenueTotal(curBounds.gte, curBounds.lt),
      this.revenueTotal(prevBounds.gte, prevBounds.lt),
      this.revenueGroups(range, groupBy),
    ]);
    const res = {
      date: dailySeries(range.start, range.end),
      revenue,
      previousRevenue,
      total,
      previousTotal,
      groups,
    };
    await this.redisCacheService.wishSet(key, res, 60 * 10);
    return res;
  }

  /* ===== 积分消耗看板（消费 + 退费）===== */

  /* 区间内按日消费额序列（amount<0 取绝对值） */
  private async dailyConsumeSeries(range: ResolvedRange): Promise<number[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    const rows = await this.balanceLogEntity
      .createQueryBuilder('bl')
      .select(`DATE(bl.createdAt) AS date, SUM(ABS(bl.amount)) AS consume`)
      .where('bl.amount < 0')
      .andWhere('bl.createdAt >= :gte', { gte })
      .andWhere('bl.createdAt < :lt', { lt })
      .groupBy('date')
      .orderBy('date')
      .getRawMany<{ date: string; consume: string | null }>();
    return this.fillSeries(rows, range, 'consume');
  }

  /* 区间消费总额（amount<0 取绝对值和） */
  private async consumeTotal(gte: Date, lt: Date): Promise<number> {
    const row = await this.balanceLogEntity
      .createQueryBuilder('bl')
      .where('bl.amount < 0')
      .andWhere('bl.createdAt >= :gte', { gte })
      .andWhere('bl.createdAt < :lt', { lt })
      .select('SUM(ABS(bl.amount)) AS totalConsume')
      .getRawOne<{ totalConsume: string | null }>();
    return Number(row?.totalConsume ?? 0);
  }

  /* 区间退费总额（account_log rechargeType=7 的 drawMjCount 求和） */
  private async refundTotal(gte: Date, lt: Date): Promise<number> {
    const row = await this.accountLogEntity
      .createQueryBuilder('al')
      .where('al.rechargeType = :rt', { rt: 7 })
      .andWhere('al.createdAt >= :gte', { gte })
      .andWhere('al.createdAt < :lt', { lt })
      .select('SUM(al.drawMjCount) AS totalRefund')
      .getRawOne<{ totalRefund: string | null }>();
    return Number(row?.totalRefund ?? 0);
  }

  /* 区间内按 balance_log.type 分组的消费额（降序前 20） */
  private async consumeByType(range: ResolvedRange): Promise<{ type: string; total: number }[]> {
    const { gte, lt } = toHalfOpenBounds(range);
    const rows = await this.balanceLogEntity
      .createQueryBuilder('bl')
      .select(`bl.type AS type, SUM(ABS(bl.amount)) AS total`)
      .where('bl.amount < 0')
      .andWhere('bl.createdAt >= :gte', { gte })
      .andWhere('bl.createdAt < :lt', { lt })
      .andWhere('bl.type IS NOT NULL')
      .groupBy('bl.type')
      .orderBy('total', 'DESC')
      .limit(20)
      .getRawMany<{ type: string; total: string | null }>();
    return rows.map((r) => ({ type: r.type || '未知', total: Number(r.total ?? 0) }));
  }

  /* 积分消耗统计：日趋势 + 环比 + 消费/退费/净消耗 + 按类型拆消费 */
  async getUsageStatistic(input: RangeInput): Promise<any> {
    const range = parseRange(input);
    const key = `admin:statistic:usage:range:${formatDate(range.start, 'YYYY-MM-DD')}_${formatDate(range.end, 'YYYY-MM-DD')}`;
    const cached = await this.redisCacheService.wishGet(key);
    if (cached) return cached;

    const prev = previousRange(range);
    const curBounds = toHalfOpenBounds(range);
    const prevBounds = toHalfOpenBounds(prev);
    const [consume, previousConsume, totalConsume, previousTotalConsume, totalRefund, previousTotalRefund, byType] = await Promise.all([
      this.dailyConsumeSeries(range),
      this.dailyConsumeSeries(prev),
      this.consumeTotal(curBounds.gte, curBounds.lt),
      this.consumeTotal(prevBounds.gte, prevBounds.lt),
      this.refundTotal(curBounds.gte, curBounds.lt),
      this.refundTotal(prevBounds.gte, prevBounds.lt),
      this.consumeByType(range),
    ]);
    const res = {
      date: dailySeries(range.start, range.end),
      consume,
      previousConsume,
      totalConsume,
      previousTotalConsume,
      totalRefund,
      previousTotalRefund,
      netConsume: totalConsume - totalRefund,
      previousNetConsume: previousTotalConsume - previousTotalRefund,
      byType,
    };
    await this.redisCacheService.wishSet(key, res, 60 * 10);
    return res;
  }

  /* ===== 任务质量统计（成功率 / 失败 / 原因）===== */

  /* 按 meta 取对应的 repo */
  private repoForTask(meta: TaskTableMeta): Repository<any> {
    switch (meta.type) {
      case 'image': return this.midjourneyEntity;
      case 'video': return this.lumaVideoEntity;
      case 'imageproc': return this.replicateEntity;
      case 'music': return this.sunoEntity;
      case '3d': return this.modelingEntity;
      default: throw new Error(`Unknown task type: ${meta.type}`);
    }
  }

  /* 区间内某任务的成功/失败计数。status 数字表用 In(数字)，字符串表用 In(字符串)。
     TypeORM In() 接受任意值数组，这里统一用 In([...])。 */
  private async taskSuccessFail(meta: TaskTableMeta, gte: Date, lt: Date): Promise<{ success: number; fail: number }> {
    const repo = this.repoForTask(meta);
    const alias = 't';
    const successQb = repo.createQueryBuilder(alias)
      .where(`${alias}.status = :s`, { s: meta.successStatus })
      .andWhere(`${alias}.createdAt >= :gte`, { gte })
      .andWhere(`${alias}.createdAt < :lt`, { lt });
    const success = await successQb.getCount();

    const failQb = repo.createQueryBuilder(alias)
      .where(`${alias}.status IN (:...f)`, { f: meta.failStatuses })
      .andWhere(`${alias}.createdAt >= :gte`, { gte })
      .andWhere(`${alias}.createdAt < :lt`, { lt });
    const fail = await failQb.getCount();
    return { success, fail };
  }

  /* 区间内某任务的失败原因 Top N（仅 hasFailureReason=true 的任务） */
  private async taskTopReasons(meta: TaskTableMeta, gte: Date, lt: Date, limit = 5): Promise<{ reason: string; count: number }[]> {
    if (!meta.hasFailureReason || !meta.reasonField) return [];
    const repo = this.repoForTask(meta);
    const alias = 't';
    const rows = await repo.createQueryBuilder(alias)
      .select(`${alias}.${meta.reasonField} AS reason, COUNT(*) AS count`)
      .where(`${alias}.status IN (:...f)`, { f: meta.failStatuses })
      .andWhere(`${alias}.createdAt >= :gte`, { gte })
      .andWhere(`${alias}.createdAt < :lt`, { lt })
      .andWhere(`${alias}.${meta.reasonField} IS NOT NULL`)
      .andWhere(`${alias}.${meta.reasonField} != ''`)
      .groupBy('reason')
      .orderBy('count', 'DESC')
      .limit(limit)
      .getRawMany<{ reason: string; count: string }>();
    return rows.map((r) => ({ reason: r.reason, count: Number(r.count) }));
  }

  /* 单个任务的区间摘要 */
  private async buildTaskSummary(meta: TaskTableMeta, gte: Date, lt: Date) {
    const { success, fail } = await this.taskSuccessFail(meta, gte, lt);
    const total = success + fail;
    const topReasons = await this.taskTopReasons(meta, gte, lt);
    return {
      type: meta.type,
      label: meta.label,
      success,
      fail,
      total,
      successRate: total === 0 ? null : Math.round((success / total) * 1000) / 10,
      topReasons,
    };
  }

  /* 任务质量统计：5 类任务的区间 + 上一期摘要 */
  async getTaskQualityStatistic(input: RangeInput): Promise<any> {
    const range = parseRange(input);
    const key = `admin:statistic:taskQuality:range:${formatDate(range.start, 'YYYY-MM-DD')}_${formatDate(range.end, 'YYYY-MM-DD')}`;
    const cached = await this.redisCacheService.wishGet(key);
    if (cached) return cached;

    const prev = previousRange(range);
    const curBounds = toHalfOpenBounds(range);
    const prevBounds = toHalfOpenBounds(prev);
    /* 串行执行避免 mock 一一对应（实际生产可并行，但为测试可预测用串行）。
       生产性能足够：5 表 × (2 count + 1 reasons) × 2 期 = 30 个小查询。 */
    const tasks: any[] = [];
    const previousTasks: any[] = [];
    for (const meta of TASK_TABLES) {
      tasks.push(await this.buildTaskSummary(meta, curBounds.gte, curBounds.lt));
      previousTasks.push(await this.buildTaskSummary(meta, prevBounds.gte, prevBounds.lt));
    }
    const res = { tasks, previousTasks };
    await this.redisCacheService.wishSet(key, res, 60 * 10);
    return res;
  }

  /* 失败任务分页列表（详情页数据） */
  async getTaskFailures(input: QueryTaskFailuresDto) {
    const page = Number(input.page ?? 1);
    const size = Number(input.size ?? 20);
    /* 选哪些任务类：指定 taskType 只查一类，否则查全部 5 类 */
    const metas = input.taskType ? [getTaskTableMeta(input.taskType)] : TASK_TABLES;

    /* 时间范围：有 startDate/endDate 用之，否则不限时间（全部失败记录） */
    let gte: Date | null = null;
    let lt: Date | null = null;
    if (input.startDate && input.endDate) {
      const range = parseRange({ startDate: input.startDate, endDate: input.endDate });
      const b = toHalfOpenBounds(range);
      gte = b.gte; lt = b.lt;
    }

    /* 对每个 meta 查失败行（带 model / reasonKeyword 模糊 + 时间 + 分页） */
    const allRows: any[] = [];
    let totalCount = 0;
    for (const meta of metas) {
      const repo = this.repoForTask(meta);
      const alias = 't';
      const qb = repo.createQueryBuilder(alias)
        .where(`${alias}.status IN (:...f)`, { f: meta.failStatuses });
      if (gte && lt) {
        qb.andWhere(`${alias}.createdAt >= :gte`, { gte }).andWhere(`${alias}.createdAt < :lt`, { lt });
      }
      if (input.model && meta.modelField) {
        qb.andWhere(`${alias}.${meta.modelField} LIKE :model`, { model: `%${input.model}%` });
      }
      if (input.reasonKeyword && meta.hasFailureReason && meta.reasonField) {
        qb.andWhere(`${alias}.${meta.reasonField} LIKE :rk`, { rk: `%${input.reasonKeyword}%` });
      }
      const rows = await qb.orderBy(`${alias}.createdAt`, 'DESC').skip((page - 1) * size).take(size).getMany();
      const count = await qb.getCount();
      totalCount += count;
      for (const r of rows) {
        allRows.push({
          id: r.id,
          taskType: meta.type,
          label: meta.label,
          status: String(r.status),
          model: meta.modelField ? (r[meta.modelField] ?? '') : '',
          reason: meta.hasFailureReason && meta.reasonField ? (r[meta.reasonField] ?? null) : null,
          userId: r.userId,
          createdAt: r.createdAt,
        });
      }
    }

    /* 跨表合并后按 createdAt 降序，再裁剪到 size（因为分页是每表各自 take size，合并后可能超 size）。
       这是一个实用近似：对详情页足够。精确跨表分页需 union，复杂度高，YAGNI。 */
    if (metas.length > 1) {
      allRows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    const trimmed = allRows.slice(0, size);
    return { rows: trimmed, count: totalCount };
  }

  /* 查询用户总数 */
  async countUsers(): Promise<number> {
    const userCount = await this.userEntity.count();
    return userCount;
  }

  /* 当天新增用户 */
  async countNewUsersToday(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const queryBuilder = this.userEntity.createQueryBuilder('user');
    const userCount = await queryBuilder.where('user.createdAt >= :today', { today }).andWhere('user.createdAt < :tomorrow', { tomorrow }).getCount();
    return userCount;
  }

  /* 聊天次数总数 */
  async countChats(): Promise<number> {
    const chatCount = await this.chatLogEntity.count({ where: { type: DeductionKey.CHAT_TYPE } });
    return chatCount;
  }

  /* 当日聊天新增次数 */
  async countNewChatsToday(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const queryBuilder = this.chatLogEntity.createQueryBuilder('chatLog');
    const chatCount = await queryBuilder
      .where('chatLog.type = :type', { type: DeductionKey.CHAT_TYPE })
      .andWhere('chatLog.createdAt >= :today', { today })
      .andWhere('chatLog.createdAt < :tomorrow', { tomorrow })
      .getCount();
    return chatCount;
  }

  /* 绘画次数总数 */
  async countDraws(): Promise<number> {
    const drawCount = await this.chatLogEntity.count({ where: { type: DeductionKey.PAINT_TYPE } });
    return drawCount;
  }

  /* 当日新增绘画次数 */
  async countNewDrawsToday(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const queryBuilder = this.chatLogEntity.createQueryBuilder('chatLog');
    const drawCount = await queryBuilder
      .where('chatLog.type = :type', { type: DeductionKey.PAINT_TYPE })
      .andWhere('chatLog.createdAt >= :today', { today })
      .andWhere('chatLog.createdAt < :tomorrow', { tomorrow })
      .getCount();
    return drawCount;
  }

  /* 统计midjourney表今日新增数量 */
  async countNewMidhourneysToday(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const queryBuilder = this.midjourneyEntity.createQueryBuilder('midjourney');
    const midjourneyCount = await queryBuilder
      .where('midjourney.createdAt >= :today', { today })
      .andWhere('midjourney.createdAt < :tomorrow', { tomorrow })
      .getCount();
    return midjourneyCount;
  }

  /* 统计midjourney总数 */
  async countMidjourneys(): Promise<number> {
    const midjourneyCount = await this.midjourneyEntity.count();
    return midjourneyCount;
  }

  /* 获取百度统计数据 */
  async getBaiduStatistics(days): Promise<{ date: string; count: number }[]> {
    const end_date = formatDate(new Date(), 'YYYYMMDD');
    const start_date = formatDate(new Date(Date.now() - Number(days - 1) * 24 * 60 * 60 * 1000), 'YYYYMMDD');
    const metrics = 'pv_count,visitor_count,ip_count,bounce_ratio,avg_visit_time';
    const method = 'overview/getTimeTrendRpt';
    const configInfo = await this.configEntity.find({ where: { configKey: In(['baiduToken', 'baiduSiteId']) } });
    const siteId = configInfo.find((c) => c.configKey === 'baiduSiteId')?.configVal;
    const accessToken = configInfo.find((c) => c.configKey === 'baiduToken')?.configVal;
    if (!siteId || !accessToken) {
      return [];
    }
    if (!siteId) {
      throw new HttpException('请先配置百度统计siteId', HttpStatus.BAD_REQUEST);
    }
    if (!accessToken) {
      throw new HttpException('请先配置百度统计accessToken', HttpStatus.BAD_REQUEST);
    }
    const url = `https://openapi.baidu.com/rest/2.0/tongji/report/getData?access_token=${accessToken}&site_id=${siteId}&method=${method}&start_date=${start_date}&end_date=${end_date}&metrics=${metrics}`;
    const res = await axios.get(url);
    const { error_code, message } = res.data;
    if (error_code === 111) {
      /* 自动刷新 */
      throw new HttpException(message || '百度授权码过期', HttpStatus.BAD_REQUEST);
    }
    /* 其他错误 */
    if (error_code && error_code !== 200) {
      throw new HttpException(message || '获取百度统计数据失败', HttpStatus.BAD_REQUEST);
    }
    /* 格式化数据 */
    return res.data.result;
  }

  /* 订单总次数  */
  async countOrders(): Promise<number> {
    const orderCount = await this.orderEntity.count();
    return orderCount;
  }

  /* 今日新增订单 */
  async countNewOrdersToday(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const queryBuilder = this.orderEntity.createQueryBuilder('order');
    const orderCount = await queryBuilder
      .where('order.createdAt >= :today', { today })
      .andWhere('order.createdAt < :tomorrow', { tomorrow })
      .getCount();
    return orderCount;
  }

  /* 视频生成总次数  */
  async countVideos(): Promise<number> {
    const videoCount = await this.lumaVideoEntity.count();
    return videoCount;
  }

  /* 今日新增视频 */
  async countNewVideosToday(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const queryBuilder = this.lumaVideoEntity.createQueryBuilder('lumaVideo');
    const videoCount = await queryBuilder
      .where('lumaVideo.createdAt >= :today', { today })
      .andWhere('lumaVideo.createdAt < :tomorrow', { tomorrow })
      .getCount();
    return videoCount;
  }
}
