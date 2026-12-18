import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskCancelService } from './taskCancel.service';
import { TaskCancelController } from './taskCancel.controller';
import { MidjourneyEntity } from '@/modules/midjourney/midjourney.entity';
import { SunoEntity } from '@/modules/suno/suno.entity';
import { lumaVideoEntity } from '@/modules/lumaVideo/entity/lumaVideo.entity';
import { replicateEntity } from '@/modules/replicate/entity/relicate.entity';
import { PicWish } from '@/modules/pic-wish/entities/pic-wish.entity';
import { UserConcurrencyModule } from '@/modules/concurrency/userConcurrency.module';

@Module({
  imports: [TypeOrmModule.forFeature([MidjourneyEntity, SunoEntity, lumaVideoEntity, replicateEntity, PicWish]), UserConcurrencyModule],
  providers: [TaskCancelService],
  controllers: [TaskCancelController],
})
export class TaskCancelModule {}
