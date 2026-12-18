import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { formatCreateOrUpdateDate } from '@/common/utils';
import { Request } from 'express';
import { SunoEntity } from './suno.entity';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { BadwordsService } from '@/modules/badwords/badwords.service';
import { In, IsNull, Like, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UserBalanceService } from '@/modules/userBalance/userBalance.service';
import { UserEntity } from '@/modules/user/user.entity';
import { UploadService } from '@/modules/upload/upload.service';

@Injectable()
export class SunoService {
  constructor(
    @InjectRepository(SunoEntity)
    private readonly sunoEntity: Repository<SunoEntity>,
    @InjectRepository(UserEntity)
    private readonly userEntity: Repository<UserEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly badwordsService: BadwordsService,
    private readonly userBalanceService: UserBalanceService,
    private readonly uploadService: UploadService,
  ) {}

  async Suno(jobData, jobId) {
    const { id, action } = jobData;
    Logger.debug(`开始生成音乐 Suno`, 'SunoService');
    try {
      /* 把任务ID绑定到DB去 */
      await this.bindJobId(id, jobId);
      /* 修改绘画记录状态为绘制中 */
      await this.updateSunoStatus(id, 2);

      let task_id;
      if (action === 'concat') {
        task_id = await this.sendSunoConcat(jobData, jobId);
      } else {
        task_id = await this.sendSuno(jobData, jobId);
      }

      Logger.debug(`开始生成音乐 task_id:${task_id}`, 'SunoService');
      if (!task_id) {
        throw new HttpException('获取任务ID失败', HttpStatus.BAD_REQUEST);
      }
      await this.sunoEntity.update({ id }, { sunoId: task_id });

      /* 开始执行检测逻辑 */
      const drawRes = await this.pollComparisonResultSuno(task_id, jobData);
      /* 把所有生成记录存入 */
      await this.updateSunoData(jobData, drawRes, jobId);
    } catch (error: any) {
      Logger.error(`音乐生成失败,${error.message || error}`, 'SunoService');
      await this.drawFailed(jobData);
      return true;
    }
  }

  async updateSunoData(jobData, drawRes, jobId) {
    const { prompt, title = '', continueClipId = '', clipId = '', category, userId, id, chnCatName, songMood, instrumental } = jobData;
    try {
      const clips = drawRes.data.clips;
      const clipsArray = Object.values(clips);
      for (const currentValue of clipsArray) {
        const index = clipsArray.indexOf(currentValue);
        const audioUrlRaw = currentValue['audio_url'];
        const imageUrlRaw = currentValue['image_large_url'];
        const videoUrlRaw = currentValue['video_url'];
        // audio 是必需产物,失败直接抛错让整体失败 + 退款;image/video 失败不阻塞,
        // 用上游 url 兜底(临时但能让用户立刻看到结果,避免一处失败拖死整首歌)
        let musicUrl = '';
        if (audioUrlRaw) {
          musicUrl = await this.uploadService.uploadFile(audioUrlRaw);
        }
        let imageUrl = '';
        if (imageUrlRaw) {
          try {
            imageUrl = await this.uploadService.uploadFile(imageUrlRaw);
          } catch (e: any) {
            Logger.warn(`封面上传失败,使用上游 url 兜底 sunoClipId=${currentValue['id']} message=${e?.message || e}`, 'SunoService');
            imageUrl = String(imageUrlRaw);
          }
        }
        let videoUrl = '';
        if (videoUrlRaw) {
          try {
            videoUrl = await this.uploadService.uploadFile(videoUrlRaw);
          } catch (e: any) {
            Logger.warn(`视频上传失败,使用上游 url 兜底 sunoClipId=${currentValue['id']} message=${e?.message || e}`, 'SunoService');
            videoUrl = String(videoUrlRaw);
          }
        }

        const isContinue = !(continueClipId == '' || continueClipId == undefined);
        const isConcat = !(clipId == '' || clipId == undefined);
        const newSunoInfo = {
          musicUrl: musicUrl,
          imageUrl: imageUrl,
          lyrics: currentValue['metadata']['prompt'],
          userId,
          prompt,
          status: 3,
          title,
          sunoId: currentValue['id'],
          categoryName: category,
          chnCatName: chnCatName,
          songMood,
          isContinue,
          isConcat,
          videoUrl,
          ...(jobData.canvasId ? { canvasId: String(jobData.canvasId), canvasNodeId: jobData.canvasNodeId || null } : {}),
          modelName: String(currentValue['model_name'] || '').slice(0, 64),
          majorModelVersion: String(currentValue['major_model_version'] || '').slice(0, 64),
          instrumental,
          jobId,
        };
        if (index == 0) {
          await this.sunoEntity.update({ id: id }, newSunoInfo);
        } else {
          await this.sunoEntity.save(newSunoInfo);
        }
      }
      return true;
    } catch (error) {
      Logger.error(`存储音乐出错,${error.message || error}`, 'SunoService');
      throw new HttpException('存储音乐出错', HttpStatus.BAD_REQUEST);
    }
  }

  //发送suno指令
  async sendSuno(jobData, jobId) {
    const {
      prompt,
      title,
      category,
      instrumental: make_instrumental = false,
      modelVersion,
      songMood,
      continueClipId: continue_clip_id = '',
      continueAt: continue_at = 0,
      mv = 'chirp-hawk',
    } = jobData;

    try {
      if (continue_clip_id !== '' && !(await this.sunoEntity.findOne({ where: { sunoId: continue_clip_id, majorModelVersion: 'v3' } }))) {
        Logger.error(`续写音乐不存在`, 'SunoService');
        throw new HttpException('续写仅可对V3.0版本生成音乐使用', HttpStatus.BAD_REQUEST);
      }

      if (make_instrumental && continue_clip_id !== '') {
        Logger.error(`无法续写纯音乐`, 'SunoService');
        throw new HttpException('无法续写纯音乐', HttpStatus.BAD_REQUEST);
      }

      /* 敏感词检测 */
      await this.badwordsService.checkBadWords(prompt, jobData.userId);
      Logger.debug(`本次音乐指令为${prompt}`, 'SunoService');

      const apiKey = await this.globalConfigService.getConfigs(['sunoProxyKey']);
      let url = await this.globalConfigService.getConfigs(['sunoProxyUrl']);
      url = `${url}/suno/submit/music`;

      const headers = {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      };

      let tags = '';
      category && (tags += category + ' ');
      songMood && (tags += songMood);

      const payload = {
        prompt,
        title,
        tags,
        continue_at: parseInt(continue_at),
        continue_clip_id: continue_clip_id,
        make_instrumental,
        mv,
        gpt_description_prompt: make_instrumental ? prompt : undefined,
      };

      Logger.debug(`开始生成音乐 url ${url} payload ${JSON.stringify(payload)}`, 'SunoService');
      const res = await axios.post(url, payload, { headers });
      Logger.debug(`创建音乐成功 完整返回数据:${JSON.stringify(res.data)}`, 'SunoService');

      if (!res.data?.data) {
        Logger.error(`创建音乐失败: 未获取到task_id, 返回数据: ${JSON.stringify(res.data)}`, 'SunoService');
        throw new HttpException('创建音乐失败: 未获取到任务ID', HttpStatus.BAD_REQUEST);
      }

      return res.data.data;
    } catch (error) {
      Logger.error(`发送指令失败,${error.response?.data || error.message}`, 'SunoService');
      throw new HttpException(error.response?.data?.message || error.message, HttpStatus.BAD_REQUEST);
    }
  }

  //发送合成指令
  async sendSunoConcat(jobData, jobId) {
    const { clipId } = jobData;
    // /* 获取到本次需要调用的key */
    // const currentRequestModelKey = await this.globalConfigService.getConfigs(['sunoProxyKey']);
    /* 敏感词检测 */
    try {
      const apiKey = await this.globalConfigService.getConfigs(['sunoProxyKey']);
      let url = await this.globalConfigService.getConfigs(['sunoProxyUrl']);
      url = `${url}/suno/v1/v3.0/music/concat`;
      const headers = {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      };
      //续写
      const payload = {
        clip_id: clipId,
      };
      const res = await axios.post(url, payload, { headers });
      return res.data.data.task_id;
    } catch (error) {
      Logger.error(`发送指令失败,${error.message}`, 'sendSunoConcat SunoService');
      const err = {
        400: '请求格式不符合要求。',
        401: 'API 密钥不正确',
      };
      try {
        Logger.error(`发送指令失败,${err[error.response.status]}`, 'SunoService');
        throw new HttpException(err[error.response.status], HttpStatus.BAD_REQUEST);
      } catch (error) {
        const errMsg = `发送指令失败 response错误发送失败 ${error.message}`;
        Logger.debug(errMsg, 'SunoService');
        throw new HttpException(errMsg, HttpStatus.BAD_REQUEST);
      }
    }
  }

  /* 轮询比对绘画结果 */
  async pollComparisonResultSuno(task_id: any, jobData) {
    Logger.debug(`开始查询音乐生成结果`, 'SunoService');
    const startTime = Date.now();
    const INTERVAL = 10000; // 每10秒查一次
    const MAX_CONSECUTIVE_FAILS = 3; // 连续失败上限,超过则中止任务避免高频查询拖死上游
    const timeout = (await this.globalConfigService.getConfigs(['mjTimeoutMs'])) * 1000 || 300000; // 超时时间 300秒
    const TIMEOUT = timeout;
    let pollingCount = 0;
    let consecutiveFails = 0;
    let drawRes = null;
    let isMatchSuccessful = false;

    try {
      while (!isMatchSuccessful && Date.now() - startTime < TIMEOUT) {
        await this.sleep(INTERVAL);
        Logger.debug(`【生成音乐】第 ${pollingCount + 1} 次开始查询`, 'SunoService');
        drawRes = await this.getMessage(task_id, jobData);
        Logger.debug(`【生成音乐】drawRes ${JSON.stringify(drawRes)}`, 'SunoService');

        if (Array.isArray(drawRes) && drawRes.length === 0) {
          // getMessage 返回 [] 表示本次查询失败(网络/上游异常)
          consecutiveFails++;
          Logger.warn(`【生成音乐】查询失败,连续失败 ${consecutiveFails}/${MAX_CONSECUTIVE_FAILS} 次`, 'SunoService');
          if (consecutiveFails >= MAX_CONSECUTIVE_FAILS) {
            await this.updateSunoStatus({ sunoId: task_id }, { status: 4 });
            this.drawFailed(jobData);
            throw new HttpException(`查询音乐生成结果连续 ${MAX_CONSECUTIVE_FAILS} 次失败,请稍后重试`, HttpStatus.BAD_REQUEST);
          }
        } else if (drawRes && drawRes.data) {
          consecutiveFails = 0; // 查询成功重置计数
          if (drawRes.data.status === 'failed') {
            throw new HttpException(drawRes.data.error_message || '生成失败', HttpStatus.BAD_REQUEST);
          }
          isMatchSuccessful = drawRes.data.status === 'completed';
        }

        pollingCount++;
      }

      if (!drawRes || (Array.isArray(drawRes) && drawRes.length === 0)) {
        await this.updateSunoStatus({ sunoId: task_id }, { status: 5 });
        this.drawFailed(jobData);
        throw new HttpException('音乐超时，请稍后再试！', HttpStatus.BAD_REQUEST);
      }

      const endTime = Date.now();
      return { ...drawRes, durationSpent: Math.floor((endTime - startTime) / 1000) };
    } catch (error) {
      Logger.error(`获取音乐结果失败: ${error.message}`, 'SunoService');
      throw new Error(`获取音乐结果失败${error.message}`);
    }
  }

  async getMessage(messageId, jobData) {
    const { modelVersion } = jobData;
    try {
      if (messageId === null) {
        await this.updateSunoStatus({ sunoId: messageId }, { status: 4 });
        this.drawFailed(jobData);
        throw new HttpException('生成音乐失败，请稍后再试！', HttpStatus.BAD_REQUEST);
      }

      const apiKey = await this.globalConfigService.getConfigs(['sunoProxyKey']);
      let url = await this.globalConfigService.getConfigs(['sunoProxyUrl']);
      url = `${url}/suno/fetch/${messageId}`;

      Logger.debug(`开始查询音乐生成结果 url ${url}`, 'SunoService');
      const headers = {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      };

      try {
        const response = await axios.get(url, {
          headers,
          timeout: 1000 * 60,
        });

        // 适配新的返回格式
        if (response.data.code === 'success') {
          const result = {
            data: {
              status: response.data.data.status === 'SUCCESS' ? 'completed' : response.data.data.status === 'FAILED' ? 'failed' : 'processing',
              progress: response.data.data.progress,
              clips: {},
              error_message: '',
            },
          };

          // 将音乐数据转换为之前的格式
          // 上游在任务早期(IN_PROGRESS / progress=0%)可能返回 data: {} / null,只在是数组时才迭代;
          // 同时透传 image_url / status / title / text / metadata 等关键字段,便于上层结果消费
          if (Array.isArray(response.data.data.data)) {
            response.data.data.data.forEach((item, index) => {
              result.data.clips[index] = {
                id: item.id,
                audio_url: item.audio_url,
                image_url: item.image_url,
                image_large_url: item.image_large_url,
                video_url: item.video_url,
                title: item.title,
                text: item.text,
                status: item.status,
                metadata: item.metadata || { prompt: item.prompt },
                model_name: item.model_name || item.mv,
                major_model_version: item.major_model_version || item.mv,
              };
            });
          }

          // 如果任务失败，添加错误信息
          if (response.data.data.status === 'FAILED') {
            result.data.error_message = response.data.data.fail_reason;
          }

          return result;
        }

        return response.data;
      } catch (error) {
        // 删除原本"立刻在 catch 内 retry"的反模式 —— 它会让单次 polling cycle 内发起 2 次请求,
        // 在上游不稳时把 2-3s 间隔的高频查询暴露给后端日志。
        // 返回 [] 让外层 pollComparisonResultSuno 按 INTERVAL=10s 节奏跑,并由连续失败计数中止。
        const errMsg = (error as any)?.message || String(error);
        Logger.error(`getMessage 查询失败: ${errMsg}`, 'getMessageSunoService');
        return [];
      }
    } catch (error) {
      Logger.error('查询绘制结果失败getMessage: getMessage', error, 'SunoService');
      return [];
    }
  }

  /* 睡眠 xs */
  async sleep(time: number) {
    return new Promise((resolve) => setTimeout(resolve, time));
  }

  /* 绑定jobId到绘画记录 */
  async bindJobId(id, jobId) {
    await this.sunoEntity.update({ id }, { jobId });
  }

  /* 修改绘制记录状态 */
  async updateSunoStatus(id, status) {
    await this.sunoEntity.update({ id }, { status });
  }

  /* 清空数据库的队列 */
  async cleanQueue() {
    try {
      await this.sunoEntity.update({ status: 2 }, { status: 4 });
    } catch (error) {
      console.log('TODO->error: ', error);
    }
  }

  /* 添加一条等待中的绘制任务 */
  async addSunoQueue(params) {
    const {
      prompt,
      title = '',
      category,
      userId,
      chnCatName,
      songMood,
      instrumental,
      styleId,
      moodId,
      customStyle,
      customMood,
      canvasId,
      canvasNodeId,
    } = params;
    /* 敏感词检测 */
    await this.badwordsService.checkBadWords(prompt, userId);
    const sunoInfo = {
      userId,
      prompt,
      status: 1,
      title,
      categoryName: customStyle || category,
      chnCatName: chnCatName,
      songMood: customMood || songMood,
      instrumental: instrumental,
      styleId,
      moodId,
      canvasId: canvasId ? String(canvasId) : null,
      canvasNodeId: canvasNodeId ? String(canvasNodeId) : null,
    };
    const { id } = await this.sunoEntity.save(sunoInfo);
    const queryBuilder = this.sunoEntity.createQueryBuilder('suno');
    return queryBuilder
      .leftJoinAndSelect('suno.mood', 'suno_mood')
      .leftJoinAndSelect('suno.style', 'suno_style')
      .where('suno.id = :id', { id })
      .getOne();
  }

  /* 队列回调绘图失败时候 */
  async drawFailed(jobData) {
    const { id, userId } = jobData;
    /* 退还本次扣除的算力：基于扣费流水原路退回 */
    try {
      if (userId && id) {
        await this.userBalanceService.refundByRelatedId(userId, `suno_${id}`);
      }
    } catch (e: any) {
      Logger.error(`音乐失败退款异常 userId=${userId} message=${e?.message || e}`, e?.stack, 'SunoService');
    }
    await this.sunoEntity.update({ id }, { status: 4 });
  }

  async getSunoList(req: Request, params) {
    try {
      const { page = 1, size = 30 } = params;
      const [rows, count] = await this.sunoEntity.findAndCount({
        where: { userId: req.user.id },
        order: { id: 'DESC' },
        take: size,
        skip: (page - 1) * size,
      });
      const data: any = { rows: formatCreateOrUpdateDate(rows), count, page };
      return data;
    } catch (error) {
      throw new HttpException('获取我的音乐列表失败', HttpStatus.BAD_REQUEST);
    }
  }

  async getProgressTask(id: number) {
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    return this.sunoEntity.findOne({ where: { id } });
  }

  async getJobClips(task: SunoEntity) {
    if (!Number.isSafeInteger(task.userId) || task.userId <= 0 || !Number.isSafeInteger(task.jobId) || task.jobId <= 0) {
      return [task];
    }
    const group = { jobId: task.jobId, userId: task.userId };
    const where = [{ ...group, canvasId: IsNull() }];
    return this.sunoEntity.find({ where: task.canvasId ? [...where, { ...group, canvasId: task.canvasId }] : where,
      select: { id: true, musicUrl: true, imageUrl: true }, order: { id: 'ASC' } });
  }

  async deleteSuno(req: Request, params) {
    const id = Number(params?.id);
    const userId = Number(req.user.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new HttpException('音乐记录参数错误', HttpStatus.BAD_REQUEST);
    const data = await this.sunoEntity.findOne({ where: { id, userId } });
    if (!data) throw new HttpException('音乐记录不存在或无权删除', HttpStatus.NOT_FOUND);
    if ([1, 2].includes(data.status)) throw new HttpException('该任务正在执行中，无法删除', HttpStatus.BAD_REQUEST);
    const result = await this.sunoEntity.softDelete({ id, userId });
    if (!result.affected) throw new HttpException('删除音乐失败,请稍后重试！', HttpStatus.BAD_REQUEST);
    return { message: '删除成功' };
  }

  async getTaskStatus(req: Request, params) {
    try {
      console.log(req.user.id);

      const res = await this.sunoEntity.findOne({ where: { userId: req.user.id, status: In([1, 2]) } });
      console.log(res);
      if (res) {
        return { message: '任务正在执行中', data: { result: true } };
      }
      return { message: '任务执行完毕', data: { result: false } };
    } catch (error) {
      throw new HttpException('查询失败,请稍后重试！', HttpStatus.BAD_REQUEST);
    }
  }

  /* 管理端获取音乐列表 */
  async getAdminSunoList(req: Request, params) {
    try {
      const { page = 1, size = 10, rec, userId, status } = params;
      const where = {};
      // rec && Object.assign(where, { rec });
      userId && Object.assign(where, { userId });
      status && Object.assign(where, { status });
      const [rows, count] = await this.sunoEntity.findAndCount({
        where,
        order: { id: 'DESC' },
        take: size,
        skip: (page - 1) * size,
      });

      const userIds = rows.map((item: any) => item.userId).filter((id) => id < 100000);
      const userInfos = await this.userEntity.find({
        where: { id: In(userIds) },
        select: { id: true, username: true, avatar: true, email: true },
      });
      rows.forEach((item: any) => {
        item.userInfo = userInfos.find((user) => user.id === item.userId);
      });
      if (req.user.role !== 'super') {
        rows.forEach((item: any) => {
          if (item.userInfo && item.userInfo.email) {
            item.userInfo.email = item.userInfo.email.replace(/(.{2}).+(.{2}@.+)/, '$1****$2');
          }
        });
      }
      return { rows, count };
    } catch (error) {
      throw new HttpException('查询失败！', HttpStatus.BAD_REQUEST);
    }
  }

  async sunoSearch(req, params) {
    const { keyword, page = 1, size = 30 } = params;
    const [rows, count] = await this.sunoEntity.findAndCount({
      where: {
        status: 3,
        title: Like(`%${keyword}%`),
        rec: 1,
      },
      order: {
        id: 'DESC',
      },
      take: size,
      skip: (page - 1) * size,
    });
    const data: any = { rows: formatCreateOrUpdateDate(rows), count, page };
    return data;
  }

  async sonoByCategory(req, params) {
    const { keyword, page = 1, size = 30, styleId } = params;
    const queryBuilder = this.sunoEntity.createQueryBuilder('suno');
    queryBuilder.leftJoinAndSelect('suno.mood', 'suno_mood').leftJoinAndSelect('suno.style', 'suno_style');

    queryBuilder.where('suno.status = 3 AND (suno.rec = 1 OR suno.type = 1)');
    keyword && queryBuilder.andWhere('suno.chnCatName like :keyword', { keyword: `%${keyword}%` });

    styleId > 0 && queryBuilder.andWhere('suno.styleId = :styleId', { styleId });

    const [rows, count] = await queryBuilder
      .orderBy('suno.id', 'DESC')
      .skip((page - 1) * size)
      .take(size)
      .getManyAndCount();

    // rows.forEach(async (item: any) => {
    //   item.userName = await this.userEntity.findOne({ where: { id: item.userId }, select: { username: true } });
    // });
    const data: any = { rows: formatCreateOrUpdateDate(rows), count, page };
    return data;
  }

  /* 推荐与取消推荐图片 */
  async recSuno(params) {
    const { id } = params;
    const draw = await this.sunoEntity.findOne({ where: { id, status: 3 } });
    if (!draw) {
      throw new HttpException('当前音乐不存在！', HttpStatus.BAD_REQUEST);
    }
    const { rec } = draw;
    const res = await this.sunoEntity.update({ id }, { rec: rec === 1 ? 0 : 1 });
    if (res.affected > 0) {
      return '操作成功！';
    }
  }

  /* 删除记录 */
  async delLog(req: Request, body) {
    const { id } = body;
    if (!id) {
      throw new HttpException('非法操作！', HttpStatus.BAD_REQUEST);
    }
    const res = await this.sunoEntity.delete({ id });
    if (res.affected > 0) {
      return '删除记录成功！';
    } else {
      throw new HttpException('删除记录失败！', HttpStatus.BAD_REQUEST);
    }
  }

  generateRandomFileName(extension: string) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const extensionWithDot = extension.startsWith('.') ? extension : `.${extension}`;
    let randomFileName = '';

    for (let i = 0; i < 10; i++) {
      randomFileName += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    return `${randomFileName}${extensionWithDot}`;
  }
}
