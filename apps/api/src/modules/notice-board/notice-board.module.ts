import { Module } from '@nestjs/common';
import { NoticeBoardService } from './notice-board.service';
import { NoticeBoardController } from './notice-board.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NoticeBoardEntity } from '@/modules/notice-board/entities/notice-board.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NoticeBoardEntity])],
  controllers: [NoticeBoardController],
  providers: [NoticeBoardService],
})
export class NoticeBoardModule {}
