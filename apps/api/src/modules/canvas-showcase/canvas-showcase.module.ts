import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CanvasShowcaseEntity } from './canvas-showcase.entity';
import { CanvasEntity } from '../canvas/canvas.entity';
import { UserEntity } from '../user/user.entity';
import { CanvasShowcaseService } from './canvas-showcase.service';
import { CanvasShowcaseController } from './canvas-showcase.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CanvasShowcaseEntity, CanvasEntity, UserEntity])],
  providers: [CanvasShowcaseService],
  controllers: [CanvasShowcaseController],
  exports: [CanvasShowcaseService],
})
export class CanvasShowcaseModule {}
