import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { lumaVideoEntity } from '../entity/lumaVideo.entity';
import type { lumaVideoFindDto } from '../dto/lumaVideo.dto';
import type { Request } from 'express';

import { Sleep, getRandomFileName } from '@/common/utils';
import Utils from '../common/utils';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { UploadService } from '@/modules/upload/upload.service';
import { UserBalanceService } from '@/modules/userBalance/userBalance.service';
import { createSafeLogger } from '@/common/utils/safeLogger';
import { isSeedance2Model } from '../common/seedanceModel';
import { mergeSeedanceVideoInfo } from '../common/seedanceDraft';

type lumaVideoEntityPartialType = Partial<lumaVideoEntity>;
const videoTaskLogger = createSafeLogger('VideoTask');

@Injectable()
export class lumaVideoService {
  constructor(
    @InjectRepository(lumaVideoEntity)
    private readonly lumaVideoEntity: Repository<lumaVideoEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly uploadService: UploadService,
    private readonly userBalanceService: UserBalanceService,
  ) { }

  async add(data: lumaVideoEntityPartialType) {
    const { luma_video_id } = data;
    videoTaskLogger.log('created', {
      lumaVideoId: luma_video_id,
      mode: data.mode,
      model: data.model || '-',
      userId: data.userId,
      canvasId: data.canvasId,
      nodeId: data.canvasNodeId,
    });
    const info = await this.findOne({ luma_video_id });
    videoTaskLogger.debug('dedupe_check', { lumaVideoId: luma_video_id });
    if (info) {
      throw new HttpException('任务已存在', HttpStatus.BAD_REQUEST);
    } else {
      return await this.lumaVideoEntity.save(data);
    }
  }

  async update(data: lumaVideoEntityPartialType) {
    const { id } = data;
    if (!id) throw new HttpException('缺失ID!', HttpStatus.BAD_REQUEST);
    const info = await this.lumaVideoEntity.findOne({
      where: {
        id,
      },
    });
    if (!info) {
      throw new HttpException('视频任务不存在', HttpStatus.BAD_REQUEST);
    }
    await this.lumaVideoEntity.update({ id }, data);
    return await this.lumaVideoEntity.findOne({
      where: { id },
    });
  }

  async findOne(query: lumaVideoEntityPartialType) {
    const { id, luma_video_id } = query;
    const queryBuilder = this.lumaVideoEntity.createQueryBuilder('luma_video');

    id && queryBuilder.andWhere('luma_video.id = :id', { id });
    luma_video_id && queryBuilder.andWhere('luma_video.luma_video_id = :luma_video_id', { luma_video_id });

    return queryBuilder.getOne();
  }

  async findSeedanceDraftTask(taskId: string, userId: number) {
    return this.lumaVideoEntity.createQueryBuilder('luma_video')
      .where('luma_video.userId = :userId', { userId })
      .andWhere('luma_video.isDelete = 0')
      .andWhere('(luma_video.luma_video_id = :taskId OR luma_video.server_id = :taskId)', { taskId })
      .getOne();
  }

  async list(query: lumaVideoEntityPartialType | lumaVideoFindDto, page = 1, pageSize = 30, req: Request) {
    const { } = query;
    const userId = req.user.id;
    const queryBuilder = this.lumaVideoEntity.createQueryBuilder('luma_video');
    queryBuilder.where('luma_video.userId = :userId', { userId });
    // 添加 isDelete 的过滤条件
    queryBuilder.andWhere('luma_video.isDelete = 0');

    // name && queryBuilder.andWhere(`luma_video.name like '%${name}%'`);
    // nameAlias && queryBuilder.andWhere(`luma_video.nameAlias like '%${nameAlias}%'`);
    // type && queryBuilder.andWhere(`luma_video.type = '${type}'`);

    const [rows, count] = await queryBuilder
      .addOrderBy('luma_video.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { rows, count };
  }

  async listAdmin(query: lumaVideoEntityPartialType | lumaVideoFindDto, page = 1, pageSize = 10, req: Request) {
    const { } = query;
    const queryBuilder = this.lumaVideoEntity.createQueryBuilder('luma_video');

    queryBuilder.leftJoinAndSelect('luma_video.user', 'user');

    const [rows, count] = await queryBuilder
      .addOrderBy('luma_video.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // Map user to userInfo and add prompt field for frontend compatibility
    const formattedRows = rows.map((row) => ({
      ...row,
      userInfo: row.user
        ? {
          id: row.user.id,
          username: row.user.username,
          avatar: row.user.avatar,
          email: row.user.email,
        }
        : null,
      prompt: row.user_prompt || row.cnPrompt || row.enPrompt || '',
    }));

    return { rows: formattedRows, count };
  }

  async del(params: lumaVideoEntityPartialType, req: Request) {
    const { id } = params;
    if (!id) {
      throw new HttpException('缺失ID!', HttpStatus.BAD_REQUEST);
    }
    try {
      await this.lumaVideoEntity.update({ id, userId: req.user.id }, { isDelete: 1 });
    } catch (error) {
      throw new HttpException(`正在被其他模块引用，无法删除！`, HttpStatus.BAD_REQUEST);
    }
    return true;
  }

  private async generateCoverUrl(videoUrl: string): Promise<string | null> {
    if (!videoUrl) return null;
    try {
      const sep = videoUrl.includes('?') ? '&' : '?';
      const snapshotUrl = `${videoUrl}${sep}x-oss-process=video/snapshot,t_1000,f_jpg,w_480,m_fast`;
      const filename = `${getRandomFileName()}.jpg`;
      const coverUrl = await this.uploadService.uploadFileFromUrl({ filename, url: snapshotUrl, dir: 'video-cover' });
      return typeof coverUrl === 'string' ? coverUrl : null;
    } catch (error) {
      videoTaskLogger.error('cover_generate_failed', error, { videoUrl });
      return null;
    }
  }

  async handleJob(jobData: lumaVideo.lumaJobData, jobId: string) {
    const { id, luma_video_id, server_id, loumaPlatform, timeout, mode } = jobData;
    let isTaskEnd = false;
    const startTime = new Date().getTime();
    let findCount = 0;
    // 获取剩余秒数：timeout 单位为 ms，与 elapsed 统一后再转为秒
    const getTimeout = () => {
      return Math.ceil((timeout - (new Date().getTime() - startTime)) / 1000);
    };
    while (!isTaskEnd && getTimeout() > 0) {
      findCount++;
      await Sleep(15);
      try {
        const current = await this.lumaVideoEntity.findOne({ where: { id } });
        if (current && String(current.status).toLowerCase() === 'failed') {
          videoTaskLogger.warn('cancelled_or_failed_stop_poll', { id, jobId });
          // 修复：抛出异常而非 break，确保 OnQueueFailed 被触发以执行退费
          throw new Error(current.failed_reason || '任务已被取消或失败');
        }
        videoTaskLogger.debug('poll', { id, jobId, attempt: findCount, secondsLeft: getTimeout(), mode });
        let taskInfo: lumaVideo.lumaRsponse;
        switch (mode) {
          //智谱
          case 'lumaBigModel': {
            taskInfo = await Utils.bigModelGetVideo(this.globalConfigService, luma_video_id);
            break;
          }
          // Runway
          case 'lumaRunwayModel': {
            taskInfo = await Utils.runwayModelGetVideo(this.globalConfigService, luma_video_id);
            break;
          }

          case 'viduModule': {
            taskInfo = await Utils.viduGetVideoTaskInfo(this.globalConfigService, luma_video_id);
            break;
          }
          case 'minimaxModel': {
            taskInfo = await Utils.minimaxGetVideoTaskInfo(this.globalConfigService, luma_video_id);
            break;
          }

          // Pika
          case 'lumaPikaModel': {
            taskInfo = await Utils.pikaGetVideoTaskInfo(this.globalConfigService, luma_video_id);
            break;
          }
          // 可灵
          case 'keling': {
            const dbInfo = await this.lumaVideoEntity.findOne({
              where: {
                id,
              },
            });
            if (!dbInfo) {
              videoTaskLogger.error('missing_task', new Error('任务不存在'), { id, jobId, mode });
              throw new Error('任务不存在!');
            }
            const actionType = dbInfo.image_url ? 'image2video' : 'text2video';
            taskInfo = await Utils.kelingGetVideoTaskInfo(this.globalConfigService, luma_video_id, actionType, dbInfo.model);
            break;
          }
          // 其他平台
          case 'lumaOther': {
            // 后台选择的使用哪个平台
            switch (loumaPlatform) {
              case 'lumaGo': {
                taskInfo = await Utils.getLumaTaskInfo(this.globalConfigService, luma_video_id);
                break;
              }
              case 'lumaOther':
              default: {
                taskInfo = await Utils.getLumaTaskInfoOther(this.globalConfigService, {
                  id: luma_video_id,
                  server_id: server_id || luma_video_id,
                  loumaPlatform,
                });
                break;
              }
            }
            break;
          }
          case 'sora2Model': {
            taskInfo = await Utils.sora2GetVideoTaskInfo(this.globalConfigService, luma_video_id);
            break;
          }
          case 'veoModel': {
            taskInfo = await Utils.veoGetVideoTaskInfo(this.globalConfigService, luma_video_id);
            break;
          }
          case 'grokModel': {
            taskInfo = await Utils.grokGetVideoTaskInfo(this.globalConfigService, luma_video_id);
            break;
          }
          case 'seedanceModel': {
            const current = await this.lumaVideoEntity.findOne({ where: { id } });
            taskInfo = await Utils.seedanceGetVideoTaskInfo(this.globalConfigService, luma_video_id, current?.model);
            break;
          }
          case 'wanModel': {
            const current = await this.lumaVideoEntity.findOne({ where: { id } });
            taskInfo = await Utils.wanGetVideoTaskInfo(this.globalConfigService, luma_video_id, current?.model);
            break;
          }
        }

        videoTaskLogger.debug('poll_response', { id, jobId, attempt: findCount, secondsLeft: getTimeout(), mode, raw: taskInfo });
        if (!taskInfo) {
          videoTaskLogger.error('missing_task_response', new Error('任务不存在'), { id, jobId, mode });
          throw new Error('任务不存在!');
        }



        if (mode === 'seedanceModel') taskInfo = mergeSeedanceVideoInfo(current?.video_info, taskInfo) as any;
        const { state, video } = taskInfo;
        if (state == 'failed') {
          isTaskEnd = true;
          const failReason =
            (taskInfo as any)?.fail_reason ||
            (taskInfo as any)?.message ||
            (taskInfo as any)?.error ||
            (taskInfo as any)?.error_message ||
            '任务失败,状态码:failed';
          videoTaskLogger.error('failed', new Error(failReason), { id, jobId, mode, providerTaskId: luma_video_id, raw: taskInfo });
          await this.lumaVideoEntity.update({ id }, { status: 'failed', video_info: taskInfo, failed_reason: failReason });
          throw new Error(failReason);
        }
        if (state == 'completed') {
          isTaskEnd = true;
          videoTaskLogger.log('completed_upstream', { id, jobId, mode, providerTaskId: luma_video_id });
          const url = typeof video?.url === 'string' ? video.url.trim() : '';
          if (!url) {
            const error = new Error('上游任务已完成，但未返回可下载的视频地址');
            videoTaskLogger.error('completed_without_video_url', error, { id, jobId, mode, providerTaskId: luma_video_id, raw: taskInfo });
            throw error;
          }
          const ossUrl = await this.uploadService.uploadFile(url);
          const coverUrl = await this.generateCoverUrl(ossUrl);
          await this.lumaVideoEntity.update(
            { id },
            {
              video_url: ossUrl,
              cover_url: coverUrl || null,
              video_info: taskInfo,
              status: state,
            },
          );
          // Seedance 2.x：沿用已配置的 Token 结算设置，BYOK 由余额服务跳过。
          if (mode === 'seedanceModel' && (taskInfo as any)?.usage?.total_tokens) {
            try {
              const dbRecord = await this.lumaVideoEntity.findOne({ where: { id } });
              if (isSeedance2Model(dbRecord?.model)) {
                const totalTokens = Number((taskInfo as any).usage.total_tokens);
                const tokenBase = Number(await this.globalConfigService.getConfigs(['seedance20TokenBase'])) || 2000;
                const floatingRatio = Number(await this.globalConfigService.getConfigs(['seedance20FloatingRatio'])) || 0;
                const realCost = Math.ceil((totalTokens / tokenBase) * (1 + floatingRatio / 100));
                videoTaskLogger.log('settled_token_billing', { id, jobId, totalTokens, tokenBase, floatingRatio, realCost });
                await this.userBalanceService.settleTokenBilling(dbRecord.userId, 'video_' + id, realCost);
              }
            } catch (settleErr) {
              videoTaskLogger.error('settle_token_billing_failed', settleErr, { id, jobId });
            }
          }
        }

        const current2 = await this.lumaVideoEntity.findOne({ where: { id } });
        if (current2 && String(current2.status).toLowerCase() === 'failed') {
          videoTaskLogger.warn('cancelled_or_failed_before_update', { id, jobId });
          // 修复：抛出异常而非 break，确保 OnQueueFailed 被触发以执行退费
          throw new Error(current2.failed_reason || '任务已被取消或失败');
        }
        await this.lumaVideoEntity
          .createQueryBuilder()
          .update(lumaVideoEntity)
          .set({ status: state as any, video_info: taskInfo as any })
          .where('id = :id', { id })
          .andWhere("status != 'failed'")
          .execute();
      } catch (error) {
        const msg = String(error?.message || error || '');
        videoTaskLogger.error('poll_failed', error, { id, jobId, mode });
        const current = await this.lumaVideoEntity.findOne({ where: { id } });
        if (current && String(current.status).toLowerCase() === 'failed') {
          videoTaskLogger.warn('cancelled_or_failed_on_error_path', { id, jobId });
          // 方案A修复：抛出异常而非 break，确保 OnQueueFailed 被触发以执行退费
          throw new Error(current.failed_reason || msg || '任务失败');
        }
        if (msg.includes('ECONNRESET') || msg.includes('ENETUNREACH') || msg.includes('ETIMEDOUT') || msg.includes('Timeout') || msg.includes('disconnected') || msg.includes('ECONNREFUSED') || msg.includes('socket hang up')) {
          continue;
        }
        throw new Error(msg);
      }
    }
    videoTaskLogger.log('ended', { id, jobId, mode, durationMs: new Date().getTime() - startTime });
    // 若循环因超时自然退出（isTaskEnd=false），主动抛出异常
    // 确保 OnQueueFailed 被触发，执行 DB 标记失败 + 退还积分
    if (!isTaskEnd) {
      throw new Error('任务轮询超时：视频生成超过最大等待时间，已自动终止');
    }
  }

  async cleanQueue() {
    await this.lumaVideoEntity.update(
      {
        status: 'pending',
      },
      {
        status: 'failed',
        failed_reason: '系统重启,任务失败!',
      },
    );
    await this.lumaVideoEntity.update(
      {
        status: 'processing',
      },
      {
        status: 'failed',
        failed_reason: '系统重启,任务失败!',
      },
    );
  }

  getEntity() {
    return this.lumaVideoEntity;
  }
}
