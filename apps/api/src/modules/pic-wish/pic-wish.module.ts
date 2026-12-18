import { Module } from '@nestjs/common';
import { PicWishService } from './pic-wish.service';
import { PicWishController } from './pic-wish.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PicWish } from '@/modules/pic-wish/entities/pic-wish.entity';
import { CanvasEntity } from '../canvas/canvas.entity';
import { TeamModule } from '../team/team.module';
import { UserConcurrencyModule } from '@/modules/concurrency/userConcurrency.module';

@Module({
  imports: [TypeOrmModule.forFeature([PicWish, CanvasEntity]), TeamModule, UserConcurrencyModule],
  controllers: [PicWishController],
  providers: [PicWishService],
})
export class PicWishModule {}
