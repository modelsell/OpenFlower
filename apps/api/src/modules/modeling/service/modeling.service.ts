import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { getTripo3dTaskInfo, uploadFile } from '../common/utils';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { ModelingEntity } from '../entity/modeling.entity';
import { IsNull, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Sleep } from '@/common/utils/tools';
import { UploadService } from '@/modules/upload/upload.service';
import { Request, Response } from 'express';
import { modelingFindDto } from '../dto/modeling.dto';

type PartialModelingEntity = Partial<ModelingEntity>;

@Injectable()
export class ModelingService {
  constructor(
    @InjectRepository(ModelingEntity)
    private readonly modelingEntity: Repository<ModelingEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly uploadService: UploadService,
  ) {}

  /**
   * 添加一个建模任务
   * @returns
   */
  async add(modeling: PartialModelingEntity) {
    const { task_id } = modeling;
    const info = await this.findOne({ task_id });
    if (info) {
      throw new HttpException('任务已存在', HttpStatus.BAD_REQUEST);
    } else {
      return await this.modelingEntity.save(modeling);
    }
  }

  /**
   * 查询一个任务详情
   */
  async findOne(query: PartialModelingEntity) {
    const { id, task_id } = query;
    const queryBuilder = this.modelingEntity.createQueryBuilder('modeling');
    id && queryBuilder.andWhere('modeling.id = :id', { id });
    task_id && queryBuilder.andWhere('modeling.task_id = :task_id', { task_id });
    return queryBuilder.getOne();
  }

  /** 获取我的建模列表 */
  async list(query: PartialModelingEntity | modelingFindDto, page = 1, pageSize = 10, req: Request) {
    const {} = query;
    const userId = req.user.id;
    const queryBuilder = this.modelingEntity.createQueryBuilder('modeling');
    queryBuilder.where('modeling.userId = :userId', { userId });

    // name && queryBuilder.andWhere(`luma_video.name like '%${name}%'`);
    // nameAlias && queryBuilder.andWhere(`luma_video.nameAlias like '%${nameAlias}%'`);
    // type && queryBuilder.andWhere(`luma_video.type = '${type}'`);

    const [rows, count] = await queryBuilder
      .addOrderBy('modeling.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { rows, count };
  }

  /**
   * 更新一个任务
   */
  async update(data: PartialModelingEntity) {
    const { id, ...resData } = data;
    if (!id) throw new HttpException('缺失ID!', HttpStatus.BAD_REQUEST);
    const info = await this.modelingEntity.findOne({
      where: {
        id,
      },
    });
    if (!info) {
      throw new HttpException('tripo3d 任务不存在', HttpStatus.BAD_REQUEST);
    }
    await this.modelingEntity.update({ id }, resData);
    return await this.modelingEntity.findOne({
      where: { id },
    });
  }

  /**
   * 处理任务
   */
  async handleJob(jobData: Modeling.ModelingJobData, jobId: string) {
    Logger.debug('modelingHandleJob', jobData);
    const { id, task_id, timeout, mode } = jobData;
    let isTaskEnd = false;
    const startTime = new Date().getTime();
    let findCount = 0;
    // 获取超时时间
    const getTimeout = () => {
      return Math.ceil(timeout - (new Date().getTime() - startTime) / 1000);
    };
    while (!isTaskEnd && getTimeout() > 0) {
      findCount++;
      await Sleep(10);
      try {
        if (mode === 'tripo3d') {
          //查询任务状态
          const { tripo3dUrl = 'https://api.tripo3d.ai/v2/openapi', tripo3dToken } = await this.globalConfigService.getConfigs([
            'tripo3dUrl',
            'tripo3dToken',
          ]);
          const taskInfo = await getTripo3dTaskInfo(task_id, tripo3dUrl, tripo3dToken);
          if (!taskInfo) throw new Error('查询任务失败');
          const { status, progress, create_time, output } = taskInfo;
          // 判断任务状态
          if (['failed', 'cancelled', 'unknown'].includes(status)) {
            // 任务失败\取消\未知情况
            isTaskEnd = true;
            throw new Error(`任务失败,状态码:${status}`);
          }
          if (status === 'success') {
            // 任务成功
            isTaskEnd = true;

            Logger.debug('Modeling handle output', output);
            // 上传oss
            const filePath = await this.uploadService.uploadFile(jobData?.pbr ? output.pbr_model : output.model);
            const imagePath = await this.uploadService.uploadFile(output.rendered_image);
            // 更新任务
            await this.update({
              id,
              progress,
              create_time,
              filePath,
              imagePath,
              status,
            });
          }
          if (['queued', 'running', null].includes(status)) {
            // 任务进行中
            await this.update({
              id,
              progress,
              status,
              create_time,
            });
          }
        }
      } catch (error) {
        Logger.error(`查询任务状态失败:${error.message}`, 'modelingVideoServer.handleJob');
        throw new Error(error.message || error);
      }
    }

    Logger.log(`任务结束,耗时:${new Date().getTime() - startTime}ms`, `lumaVideoServer.handleJob ${jobId}`);
  }

  getEntity() {
    return this.modelingEntity;
  }

  async cleanQueue() {
    await this.modelingEntity.update(
      {
        status: 'queued',
      },
      {
        status: 'failed',
        failed_reason: '系统重启,任务失败!',
      },
    );
    await this.modelingEntity.update(
      {
        status: 'running',
      },
      {
        status: 'failed',
        failed_reason: '系统重启,任务失败!',
      },
    );
    await this.modelingEntity.update(
      {
        status: IsNull(),
      },
      {
        status: 'failed',
        failed_reason: '系统重启,任务失败!',
      },
    );
  }

  async del(params: PartialModelingEntity, req: Request) {
    const { id } = params;
    if (!id) {
      throw new HttpException('缺失ID!', HttpStatus.BAD_REQUEST);
    }
    try {
      await this.modelingEntity.delete({ id, userId: req.user.id });
    } catch (error) {
      throw new HttpException(`正在被其他模块引用，无法删除！`, HttpStatus.BAD_REQUEST);
    }
    return true;
  }
}
