import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { replicateEntity } from '../entity/relicate.entity';
import type { GetListDto } from '../dto/relicate.dto';
import type { Request } from 'express';

import { Sleep, getRandomFileName } from '@/common/utils';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { UploadService } from '@/modules/upload/upload.service';
import RelicateUtils from '../common/utils';
import { baseRequest } from '@/common/utils/baseRequest';

type replicateEntityPartialType = Partial<replicateEntity>;

@Injectable()
export class replicateService {
  constructor(
    @InjectRepository(replicateEntity)
    private readonly replicateEntity: Repository<replicateEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly uploadService: UploadService,
  ) {}

  async list(query: GetListDto, userId?: number) {
    const { page = 1, pageSize = 10 } = query;
    const queBuilder = this.replicateEntity.createQueryBuilder('replicate');
    userId && queBuilder.where('replicate.userId = :userId', { userId });

    const [list, total] = await queBuilder
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .orderBy('replicate.createdAt', 'DESC')
      .getManyAndCount();
    return {
      list,
      total,
    };
  }

  async del(id: number, userId?: number) {
    if (!id) throw new HttpException('id不能为空', HttpStatus.BAD_REQUEST);
    const queBuilder = this.replicateEntity.createQueryBuilder('replicate');
    userId && queBuilder.where('replicate.userId = :userId', { userId });
    const res = await queBuilder.delete().where('replicate.id = :id', { id }).delete().execute();
    return res;
  }

  async handleJob(job: Replicate.Job, jobId: string) {
    const { dbInfo, getUrl, timeout } = job;
    let requestUrl = getUrl;
    try {
      const uri = await this.globalConfigService.getConfigs(['replicate_url']);
      if (uri) {
        const str = JSON.stringify(job).replace('https://api.replicate.com', uri);
        requestUrl = JSON.parse(str).getUrl;
      }
    } catch (error) {}
    const { type } = dbInfo;
    let isTaskEnd = false;
    const startTime = new Date().getTime();
    let findCount = 0;
    // 获取超时时间
    const getTimeout = () => {
      return Math.ceil(timeout - (new Date().getTime() - startTime) / 1000);
    };
    Logger.log(`replicateService.handleJob ${jobId}任务
job:${JSON.stringify(job)}
超时时间还有:${getTimeout()}秒
`);
    this.replicateEntity.update(
      {
        id: dbInfo.id,
      },
      {
        jobId: jobId,
      },
    );

    while (!isTaskEnd && getTimeout() > 0) {
      findCount++;
      await Sleep(10);
      try {
        const current = await this.replicateEntity.findOne({ where: { id: dbInfo.id } });
        if (current && String(current.status) === 'failed') {
          Logger.log(`任务已被取消或失败，停止轮询 id=${dbInfo.id}`, `replicateService.handleJob ${jobId}`);
          isTaskEnd = true;
          break;
        }
        const token = await RelicateUtils.getCustomToken(this.globalConfigService);
        const resp = await baseRequest<Replicate.TaskFindInfo>({
          url: requestUrl,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        Logger.log(`第${findCount}次 还剩下${getTimeout()}秒 replicateService.handleJob ${jobId} 任务查询! ${JSON.stringify(resp)}`);
        if (resp.status == 'succeeded') {
          let url = '';
          // if (resp.output?.images) {
          //   url = resp.output.images[0]
          // }
          // if (resp.output?.image) {
          //   url = resp.output.image
          // }
          if (type == 'ecommerce' || type == 'realistic') {
            url = resp.output.images[0];
          }
          if (type == 'realisticoutpainter') {
            url = resp.output.image;
          }
          const filename = Math.random().toString(36).substr(2) + +new Date() + Math.random().toString(36).substr(2) + '.png';
          // 获取图片 名字
          const ossUrl = await this.uploadService.uploadFile(url);
          // 上传图片
          isTaskEnd = true;
          this.replicateEntity.update(
            {
              id: dbInfo.id,
            },
            {
              status: 'succeeded',
              image_url: ossUrl,
            },
          );
        }
      } catch (error) {
        Logger.error(`replicateService.handleJob ${jobId} 任务查询失败! ${error.message}`);
        const current = await this.replicateEntity.findOne({ where: { id: dbInfo.id } });
        if (current && String(current.status) === 'failed') {
          Logger.log(`任务已被取消或失败，停止轮询(异常路径) id=${dbInfo.id}`, `replicateService.handleJob ${jobId}`);
          isTaskEnd = true;
          break;
        }
        isTaskEnd = true;
        this.replicateEntity.update(
          {
            id: dbInfo.id,
          },
          {
            status: 'failed',
            failed_reason: error.message || '任务查询失败',
          },
        );
        throw new HttpException('任务查询失败', HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }
  }

  getEntity() {
    return this.replicateEntity;
  }

  cleanQueue() {
    // 清除队列
    this.replicateEntity.update({ status: 'starting' }, { status: 'failed' });
  }
}
