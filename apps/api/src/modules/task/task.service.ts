import { UserEntity } from '../user/user.entity';
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { ModelsService } from '../models/models.service';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(UserBalanceEntity)
    private readonly userBalanceEntity: Repository<UserBalanceEntity>,
    @InjectRepository(BalanceLogEntity)
    private readonly balanceLogEntity: Repository<BalanceLogEntity>,
    private readonly modelsService: ModelsService,
  ) {}

  /* 每两钟执行一次检测会员过期任务 */
  // @Cron(CronExpression.EVERY_2_SECONDS)
  @Cron(CronExpression.EVERY_5_MINUTES)
  async checkUserMemerExpire() {
    const now = new Date();
    const candidates = await this.userBalanceEntity.find({ where: { expirationTime: LessThanOrEqual(now) }, select: { id: true, userId: true } });
    for (const candidate of candidates) {
      await this.userBalanceEntity.manager.transaction(async manager => {
        // Renewals and consumption lock the same owner before changing any balance.
        await manager.findOne(UserEntity, { where: { id: candidate.userId }, select: { id: true }, lock: { mode: 'pessimistic_write' } });
        const wallet = await manager.findOne(UserBalanceEntity, { where: { id: candidate.id, expirationTime: LessThanOrEqual(now) }, lock: { mode: 'pessimistic_write' } });
        if (!wallet) return;
        for (const balanceType of ['memberModel3Count', 'memberModel4Count', 'memberDrawMjCount']) {
          const amount = Number(wallet[balanceType] || 0);
          if (amount > 0) await manager.save(BalanceLogEntity, { userId: wallet.userId, type: 'MEMBER_EXPIRE', amount: -amount,
            balanceType, remark: '会员到期，会员积分失效', operatorId: wallet.userId });
        }
        await manager.update(UserBalanceEntity, wallet.id, { expirationTime: null, packageId: 0, memberModel3Count: 0, memberModel4Count: 0, memberDrawMjCount: 0 });
      });
    }
  }

  /* 每小时检测一次授权 */
  @Cron('0 0 */5 * *')
  refreshBaiduAccesstoken() {
    this.modelsService.refreshBaiduAccesstoken();
  }
}
