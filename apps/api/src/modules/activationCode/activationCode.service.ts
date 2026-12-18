import { createHash, randomBytes } from 'crypto';
import { UserStatusEnum } from '@/common/constants/user.constant';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { ActivationCodeEntity } from './activationCode.entity';
import { UserEntity } from '../user/user.entity';
import { generateRandomString } from '@/common/utils/createRandomInviteCode';

@Injectable()
export class ActivationCodeService {
  constructor(
    @InjectRepository(ActivationCodeEntity)
    private readonly activationCodeEntity: Repository<ActivationCodeEntity>,
    @InjectRepository(UserEntity)
    private readonly userEntity: Repository<UserEntity>,
  ) {}

  /* 验证并使用激活码 */
  async useActivationCode(code: string, userId: number) {
    if (typeof code !== 'string' || !code.trim() || code.length > 32) throw new HttpException('激活码无效', HttpStatus.BAD_REQUEST);
    return this.activationCodeEntity.manager.transaction(async manager => {
      const user = await manager.findOne(UserEntity, { where: { id: userId }, lock: { mode: 'pessimistic_write' } });
      if (!user || user.status !== UserStatusEnum.PENDING) throw new HttpException('当前账户不能激活', HttpStatus.FORBIDDEN);
      const item = await manager.findOne(ActivationCodeEntity, { where: { code }, lock: { mode: 'pessimistic_write' } });
      if (!item || item.status !== 1 || item.usedCount >= item.totalCount || (item.expirationTime && item.expirationTime <= new Date()) ||
          (item.taskUserId && item.taskUserId !== userId) || (item.batchName === '用户任务奖励(24H)' && !item.taskReviewerId)) {
        throw new HttpException('激活码无效或已使用', HttpStatus.BAD_REQUEST);
      }
      await manager.update(ActivationCodeEntity, item.id, { usedCount: item.usedCount + 1, usedByUserId: userId, usedByUsername: user.username });
      await manager.update(UserEntity, { id: userId, status: UserStatusEnum.PENDING }, { status: UserStatusEnum.ACTIVE, activatedByCode: code });
      return { message: '激活成功' };
    });
  }

  /* Admin: 分页查询 */
  async findAll(query: any) {
    let { page = 1, size = 10, code, batchName, status } = query;
    page = Number(page);
    size = Number(size);
    const where: any = {};
    if (code) where.code = Like(`%${code}%`);
    if (batchName) where.batchName = Like(`%${batchName}%`);
    // 修复：只有当 status 不是空字符串且不是 undefined 时才过滤
    if (status !== '' && status !== undefined) {
      where.status = Number(status);
    }

    const [rows, count] = await this.activationCodeEntity.findAndCount({
      skip: (page - 1) * size,
      take: size,
      where,
      order: { createdAt: 'DESC' },
    });
    return { rows, count };
  }

  /* Admin: 创建激活码 */
  async create(body: any) {
    const { code, totalCount = 1, batchName, expirationTime } = body;
    if (code) {
      const exist = await this.activationCodeEntity.findOne({ where: { code } });
      if (exist) throw new HttpException('激活码已存在', HttpStatus.BAD_REQUEST);
    }
    const finalCode = code || generateRandomString().slice(0, 8); // 默认生成8位
    return await this.activationCodeEntity.save({
      code: finalCode,
      totalCount,
      batchName,
      expirationTime,
    });
  }

  /* Admin: 批量生成 */
  async batchGenerate(body: any) {
    const { count = 10, totalCount = 1, batchName, expirationTime } = body;
    const codes = [];
    for (let i = 0; i < count; i++) {
      codes.push({
        code: generateRandomString().slice(0, 8),
        totalCount,
        batchName,
        expirationTime,
      });
    }
    return await this.activationCodeEntity.save(codes);
  }

  /* Admin: 更新 */
  async update(id: number, body: any) {
    const item = await this.activationCodeEntity.findOne({ where: { id } });
    if (!item || item.taskUserId) throw new HttpException('请通过任务审核操作', HttpStatus.BAD_REQUEST);
    const { code, totalCount, batchName, expirationTime, status } = body;
    return this.activationCodeEntity.update(id, { code, totalCount, batchName, expirationTime, status });
  }

  /* Admin: 删除 */
  async delete(id: number) {
    return await this.activationCodeEntity.delete(id);
  }

  /* 用户任务专用：生成一个单次激活码 */
  async genTaskCode(userId: number, link: string) {
    let url: URL;
    try {
      url = new URL(link);
      if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          !['xiaohongshu.com', 'xhslink.com'].some(host => url.hostname === host || url.hostname.endsWith('.' + host)) ||
          url.pathname.length < 2) throw new Error();
    } catch { throw new HttpException('请填写有效的小红书作品链接', HttpStatus.BAD_REQUEST); }
    const evidence = url.origin + url.pathname;
    if (evidence.length > 512) throw new HttpException('作品链接过长', HttpStatus.BAD_REQUEST);
    return this.activationCodeEntity.manager.transaction(async manager => {
      const owner = await manager.findOne(UserEntity, { where: { id: userId }, lock: { mode: 'pessimistic_write' } });
      if (!owner || owner.status !== UserStatusEnum.PENDING) throw new HttpException('当前账户无法领取任务激活码', HttpStatus.FORBIDDEN);
      let claim = await manager.findOne(ActivationCodeEntity, { where: { taskUserId: userId }, lock: { mode: 'pessimistic_write' } });
      if (!claim || (claim.status === -1 && claim.taskEvidence !== evidence)) {
        const taskEvidenceHash = createHash('sha256').update(evidence).digest('hex');
        try {
          claim = await manager.save(ActivationCodeEntity, {
            ...claim, taskUserId: userId, taskEvidence: evidence, taskEvidenceHash, taskReviewerId: null,
            code: randomBytes(16).toString('hex'), batchName: '用户任务奖励(24H)', status: 0, totalCount: 1, usedCount: 0,
          });
        } catch (error) {
          if (error?.code === 'ER_DUP_ENTRY') throw new HttpException('作品已提交审核', HttpStatus.CONFLICT);
          throw error;
        }
      }
      const approved = claim.status === 1 && claim.taskReviewerId && claim.expirationTime > new Date() && claim.usedCount === 0;
      return { status: approved ? 'approved' : claim.status === 0 ? 'pending' : 'closed', code: approved ? claim.code : undefined };
    });
  }

  async reviewTask(id: number, approve: boolean, reviewer: number) {
    if (!Number.isSafeInteger(id) || typeof approve !== 'boolean') throw new HttpException('审核参数无效', HttpStatus.BAD_REQUEST);
    return this.activationCodeEntity.manager.transaction(async manager => {
      const claim = await manager.findOne(ActivationCodeEntity, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!claim?.taskUserId || claim.status !== 0 || !claim.taskEvidence || reviewer === claim.taskUserId) throw new HttpException('申请不可审核', HttpStatus.CONFLICT);
      await manager.update(ActivationCodeEntity, claim.id, { status: approve ? 1 : -1, taskReviewerId: reviewer,
        expirationTime: new Date(Date.now() + 24 * 60 * 60 * 1000) });
      return { approved: approve };
    });
  }

  /* 获取用户的邀请码列表（自动生成5个） */
  async getUserInviteCodes(userId: number) {
    // 获取用户现有的邀请码
    let codes = await this.activationCodeEntity.find({
      where: { creatorUserId: userId },
      order: { createdAt: 'ASC' },
    });

    // 如果不足5个，自动生成补齐
    const needToGenerate = Math.max(0, 5 - codes.length);
    if (needToGenerate > 0) {
      // 逐个插入，避免批量插入遇到重复码导致整体失败
      let createdCount = 0;
      let attempts = 0;
      const maxAttempts = needToGenerate * 10;

      while (createdCount < needToGenerate && attempts < maxAttempts) {
        attempts++;
        const code = generateRandomString().slice(0, 8).toUpperCase();
        try {
          await this.activationCodeEntity.insert({
            code,
            totalCount: 1,
            usedCount: 0,
            status: 1,
            batchName: '用户邀请码',
            creatorUserId: userId,
          });
          createdCount++;
        } catch (e: any) {
          // MySQL 唯一键冲突：继续重试生成新码
          if (e?.code === 'ER_DUP_ENTRY') continue;
          throw e;
        }
      }

      // 重新获取邀请码
      codes = await this.activationCodeEntity.find({
        where: { creatorUserId: userId },
        order: { createdAt: 'ASC' },
      });
    }

    // 格式化返回数据
    // 兜底：只返回5个，避免前端旧逻辑出现负数组长度
    const finalCodes = codes.length > 5 ? codes.slice(0, 5) : codes;
    return finalCodes.map((c) => ({
      id: c.id,
      code: c.code,
      status: c.usedCount >= c.totalCount ? 'used' : 'active',
      usedBy: c.usedByUsername,
      usedAt: c.updatedAt,
    }));
  }
}
