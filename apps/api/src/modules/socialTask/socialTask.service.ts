import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SocialTaskEntity, SocialTaskStage, SocialTaskVerifyStatus } from './socialTask.entity';
import { UserBalanceService } from '../userBalance/userBalance.service';
import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';
import { createRandomUid } from '@/common/utils';
import { Request } from 'express';

@Injectable()
export class SocialTaskService {
  private readonly logger = new Logger(SocialTaskService.name);
  private readonly SOCIAL_TASK_REWARD_AMOUNT = 300; // 奖励积分数量，可配置

  constructor(
    @InjectRepository(SocialTaskEntity)
    private readonly socialTaskEntity: Repository<SocialTaskEntity>,
    @InjectRepository(BalanceLogEntity)
    private readonly balanceLogEntity: Repository<BalanceLogEntity>,
    @InjectRepository(UserBalanceEntity)
    private readonly userBalanceEntity: Repository<UserBalanceEntity>,
    private readonly userBalanceService: UserBalanceService,
  ) {}

  /**
   * 提交社交任务链接
   */
  async submitTask(req: Request, link: string) {
    const userId = (req.user as any).id;

    // 1. 检查用户是否已经完成过此任务
    const existingTask = await this.socialTaskEntity.findOne({
      where: { userId, verifyStatus: SocialTaskVerifyStatus.APPROVED },
    });

    if (existingTask) {
      throw new HttpException('您已经完成过此任务，无法重复领取奖励', HttpStatus.BAD_REQUEST);
    }

    // 2. 检查链接是否已被其他用户使用（防作弊）
    const existingLink = await this.socialTaskEntity.findOne({
      where: { postLink: link },
    });

    if (existingLink && existingLink.userId !== userId) {
      throw new HttpException('该链接已被其他用户使用，请提交您自己的链接', HttpStatus.BAD_REQUEST);
    }

    // 3. 检查用户是否已有待审核的任务
    const pendingTask = await this.socialTaskEntity.findOne({
      where: { userId, verifyStatus: SocialTaskVerifyStatus.PENDING },
    });

    let task: SocialTaskEntity;
    if (pendingTask) {
      // 更新现有任务
      pendingTask.postLink = link;
      pendingTask.submittedAt = new Date();
      pendingTask.stage = SocialTaskStage.SUBMITTED_LINK;
      task = await this.socialTaskEntity.save(pendingTask);
    } else {
      // 创建新任务
      const taskId = `social_task_${userId}_${Date.now()}_${createRandomUid()}`;
      task = await this.socialTaskEntity.save({
        userId,
        taskId,
        stage: SocialTaskStage.SUBMITTED_LINK,
        postLink: link,
        submittedAt: new Date(),
        verifyStatus: SocialTaskVerifyStatus.PENDING,
      });
    }

    // 4. 自动审核通过（可以根据需求改为手动审核）
    // 这里直接设置为 APPROVED，实际生产环境可能需要人工审核
    task.verifyStatus = SocialTaskVerifyStatus.APPROVED;
    task.stage = SocialTaskStage.COMPLETED;
    await this.socialTaskEntity.save(task);

    // 5. 发放奖励积分
    await this.grantReward(userId, task.id, link);

    // 6. 获取用户最新余额
    const userBalance = await this.userBalanceEntity.findOne({ where: { userId } });
    const newBalance = {
      model3Count: userBalance?.model3Count || 0,
      model4Count: userBalance?.model4Count || 0,
      drawMjCount: userBalance?.drawMjCount || 0,
    };

    this.logger.log(`用户 ${userId} 完成社交任务，获得 ${this.SOCIAL_TASK_REWARD_AMOUNT} 积分奖励`);

    return {
      success: true,
      message: '任务提交成功！奖励已发放',
      newBalance,
      rewardAmount: this.SOCIAL_TASK_REWARD_AMOUNT,
    };
  }

  /**
   * 发放奖励
   */
  private async grantReward(userId: number, taskId: number, postLink: string) {
    // 添加余额（这里使用 model3Count 作为奖励，可根据实际需求调整）
    await this.userBalanceService.addBalanceToUser(userId, {
      model3Count: this.SOCIAL_TASK_REWARD_AMOUNT,
    });

    // 记录余额日志
    await this.balanceLogEntity.save({
      userId,
      type: 'SOCIAL_TASK_REWARD',
      amount: this.SOCIAL_TASK_REWARD_AMOUNT,
      balanceType: 'model3',
      remark: `社交任务奖励 - 小红书链接: ${postLink}`,
      metaData: JSON.stringify({
        taskId,
        postLink,
        socialPlatform: 'rednote',
        rewardType: 'SOCIAL_TASK_REWARD',
      }),
      status: 'VERIFIED',
    });

    // 记录充值日志（如果需要）
    // await this.userBalanceService.saveRecordRechargeLog({
    //   userId,
    //   rechargeType: RechargeType.SOCIAL_TASK_REWARD,
    //   model3Count: this.SOCIAL_TASK_REWARD_AMOUNT,
    // });
  }

  /**
   * 获取用户任务状态
   */
  async getUserTaskStatus(req: Request) {
    const userId = (req.user as any).id;
    const task = await this.socialTaskEntity.findOne({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    return {
      hasCompleted: task?.verifyStatus === SocialTaskVerifyStatus.APPROVED,
      hasPending: task?.verifyStatus === SocialTaskVerifyStatus.PENDING,
      stage: task?.stage || null,
      postLink: task?.postLink || null,
    };
  }
}
