import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { MidjourneyEntity } from '@/modules/midjourney/midjourney.entity';
import { SunoEntity } from '@/modules/suno/suno.entity';
import { lumaVideoEntity } from '@/modules/lumaVideo/entity/lumaVideo.entity';
import { replicateEntity } from '@/modules/replicate/entity/relicate.entity';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { UserBalanceService } from '@/modules/userBalance/userBalance.service';
import { RedisCacheService } from '@/modules/redisCache/redisCache.service';

@Injectable()
export class UserConcurrencyService {
  constructor(
    @InjectRepository(MidjourneyEntity)
    private readonly midjourneyRepo: Repository<MidjourneyEntity>,
    @InjectRepository(SunoEntity)
    private readonly sunoRepo: Repository<SunoEntity>,
    @InjectRepository(lumaVideoEntity)
    private readonly lumaRepo: Repository<lumaVideoEntity>,
    @InjectRepository(replicateEntity)
    private readonly replicateRepo: Repository<replicateEntity>,
    private readonly globalConfig: GlobalConfigService,
    private readonly userBalanceService: UserBalanceService,
    private readonly redis: RedisCacheService,
  ) {}

  async getLimitForUser(userId: number) {
    const balance = await this.userBalanceService.queryUserBalance(userId);
    // 有效会员：packageId>0 且未过期
    const isMember = !!balance?.packageId && (!balance?.expirationTime || new Date(balance.expirationTime).getTime() > Date.now());
    if (isMember) {
      // 读取套餐并发限制
      const pkgLimit = await this.getPackageConcurrencyLimit(balance.packageId);
      if (pkgLimit && pkgLimit > 0) return pkgLimit;
    }
    const defVal = await this.globalConfig.getConfigs(['defaultUserConcurrencyLimit']);
    const n = Number(defVal ?? 2);
    return isNaN(n) ? 2 : n;
  }

  private async getPackageConcurrencyLimit(packageId: number): Promise<number | null> {
    // 直接通过 UserBalanceService 不提供套餐详情，改用原生查询以减少耦合
    const res = await (this.midjourneyRepo.manager as any).query('SELECT concurrencyLimit FROM crami_package WHERE id = ? LIMIT 1', [packageId]);
    const val = res?.[0]?.concurrencyLimit;
    const n = Number(val);
    return isNaN(n) ? null : n;
  }

  async countActiveUserTasks(userId: number) {
    const [mj, suno, luma, rep, picLocks] = await Promise.all([
      this.midjourneyRepo.count({ where: { userId, status: In([1, 2]) } }),
      this.sunoRepo.count({ where: { userId, status: In([1, 2]) } }),
      this.lumaRepo.count({ where: { userId, status: In(['pending', 'processing', 'running', 'queued']) } }),
      this.replicateRepo.count({ where: { userId, status: 'starting' } }),
      this.countPicLocks(userId),
    ]);
    return mj + suno + luma + rep + picLocks;
  }

  private async countPicLocks(userId: number) {
    const c = this.redis.getClient();
    if (!c) return 0;
    try {
      const keys = await (c as any).keys(`pic:lock:${userId}:*`);
      return Array.isArray(keys) ? keys.length : 0;
    } catch {
      return 0;
    }
  }

  async assertCanStartTask(userId: number) {
    const balance = await this.userBalanceService.queryUserBalance(userId);
    const isMember = !!balance?.packageId && (!balance?.expirationTime || new Date(balance.expirationTime).getTime() > Date.now());
    const pkgLimit = isMember ? await this.getPackageConcurrencyLimit(balance.packageId) : null;
    const defVal = await this.globalConfig.getConfigs(['defaultUserConcurrencyLimit']);
    const defLimit = Number(defVal ?? 2) || 2;
    const limit = pkgLimit && pkgLimit > 0 ? pkgLimit : defLimit;
    const current = await this.countActiveUserTasks(userId);
    if (current >= limit) {
      const msg =
        pkgLimit && pkgLimit > 0
          ? `当前套餐并发上限${pkgLimit}个任务，请等待其他任务完成后重试`
          : `当前默认并发上限${defLimit}个任务，请等待其他任务完成后重试`;
      throw new HttpException(msg, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  async acquirePicLock(userId: number, type: string, fingerprint?: string, ttlMs = 300000) {
    const c = this.redis.getClient();
    if (!c) return true;
    const key = `pic:lock:${userId}:${type}${fingerprint ? ':' + fingerprint : ''}`;
    const ok = await (c as any).set(key, '1', { NX: true, PX: ttlMs });
    return !!ok;
  }

  async releasePicLock(userId: number, type: string, fingerprint?: string) {
    const c = this.redis.getClient();
    if (!c) return;
    const key = `pic:lock:${userId}:${type}${fingerprint ? ':' + fingerprint : ''}`;
    await (c as any).del(key);
  }
}
