import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MidjourneyEntity } from '@/modules/midjourney/midjourney.entity';
import { SunoEntity } from '@/modules/suno/suno.entity';
import { lumaVideoEntity } from '@/modules/lumaVideo/entity/lumaVideo.entity';
import { replicateEntity } from '@/modules/replicate/entity/relicate.entity';
import { PicWish } from '@/modules/pic-wish/entities/pic-wish.entity';
import { MidjourneyStatusEnum } from '@/common/constants/midjourney.constant';
import { UserConcurrencyService } from '@/modules/concurrency/userConcurrency.service';

@Injectable()
export class TaskCancelService {
  constructor(
    @InjectRepository(MidjourneyEntity) private readonly mjRepo: Repository<MidjourneyEntity>,
    @InjectRepository(SunoEntity) private readonly sunoRepo: Repository<SunoEntity>,
    @InjectRepository(lumaVideoEntity) private readonly videoRepo: Repository<lumaVideoEntity>,
    @InjectRepository(replicateEntity) private readonly replRepo: Repository<replicateEntity>,
    @InjectRepository(PicWish) private readonly picRepo: Repository<PicWish>,
    private readonly userConc: UserConcurrencyService,
  ) {}

  async cancel(userId: number, category: 'image' | 'video' | 'music' | 'process' | 'pic', id: number) {
    if (!id) throw new HttpException('缺少任务ID', HttpStatus.BAD_REQUEST);
    switch (category) {
      case 'image':
        return await this.cancelImage(userId, id);
      case 'video':
        return await this.cancelVideo(userId, id);
      case 'music':
        return await this.cancelMusic(userId, id);
      case 'process':
        return await this.cancelProcess(userId, id);
      case 'pic':
        return await this.cancelPic(userId, id);
      default:
        throw new HttpException('不支持的任务类型', HttpStatus.BAD_REQUEST);
    }
  }

  async delete(userId: number, category: 'image' | 'video' | 'music' | 'process' | 'pic', id: number) {
    if (!id) throw new HttpException('缺少任务ID', HttpStatus.BAD_REQUEST);
    switch (category) {
      case 'image': {
        const it = await this.mjRepo.findOne({ where: { id, userId } });
        if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
        await this.mjRepo.update({ id }, { isDelete: 1 });
        return true;
      }
      case 'video': {
        const it = await this.videoRepo.findOne({ where: { id, userId } });
        if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
        await this.videoRepo.update({ id }, { isDelete: 1 } as any);
        return true;
      }
      case 'music': {
        const it = await this.sunoRepo.findOne({ where: { id, userId } });
        if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
        await this.sunoRepo.update({ id }, { deletedAt: new Date() } as any);
        return true;
      }
      case 'process': {
        const it = await this.replRepo.findOne({ where: { id, userId } });
        if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
        await this.replRepo.softDelete({ id });
        return true;
      }
      case 'pic': {
        const it = await this.picRepo.findOne({ where: { id, userId } });
        if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
        await this.picRepo.softDelete({ id });
        return true;
      }
      default:
        throw new HttpException('不支持的任务类型', HttpStatus.BAD_REQUEST);
    }
  }

  private async cancelImage(userId: number, id: number) {
    const it = await this.mjRepo.findOne({ where: { id, userId } });
    if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
    await this.mjRepo.update({ id }, { status: MidjourneyStatusEnum.DRAWFAIL, failedReason: '用户主动取消' });
    return true;
  }

  private async cancelVideo(userId: number, id: number) {
    const it = await this.videoRepo.findOne({ where: { id, userId } });
    if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
    await this.videoRepo.update({ id }, { status: 'failed' as any, failed_reason: '用户主动取消' });
    return true;
  }

  private async cancelMusic(userId: number, id: number) {
    const it = await this.sunoRepo.findOne({ where: { id, userId } });
    if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
    await this.sunoRepo.update({ id }, { status: 4 });
    return true;
  }

  private async cancelProcess(userId: number, id: number) {
    const it = await this.replRepo.findOne({ where: { id, userId } });
    if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
    await this.replRepo.update({ id }, { status: 'failed' as any, failed_reason: '用户主动取消' });
    return true;
  }

  private async cancelPic(userId: number, id: number) {
    const it = await this.picRepo.findOne({ where: { id, userId } });
    if (!it) throw new HttpException('任务不存在', HttpStatus.NOT_FOUND);
    await this.picRepo.update({ id }, { status: 3, responseJson: JSON.stringify({ error: { message: '用户主动取消' } }) });
    const fingerprint = String(it.originalImageUrl || '').slice(0, 64);
    try {
      await this.userConc.releasePicLock(userId, String(it.type || 'segmentation'), fingerprint);
    } catch {}
    return true;
  }
}
