import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CanvasTagsEntity } from './canvasTags.entity';
import { CanvasTagsService } from './canvasTags.service';
import { CanvasTagsController } from './canvasTags.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CanvasTagsEntity])],
  controllers: [CanvasTagsController],
  providers: [CanvasTagsService],
  exports: [CanvasTagsService],
})
export class CanvasTagsModule {}
