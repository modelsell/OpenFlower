import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CanvasTemplateEntity } from './canvasTemplate.entity';
import { CanvasEntity } from '../canvas/canvas.entity';
import { CanvasTemplateService } from './canvasTemplate.service';
import { CanvasTemplateController } from './canvasTemplate.controller';
import { TeamModule } from '../team/team.module';

@Module({
  imports: [TypeOrmModule.forFeature([CanvasTemplateEntity, CanvasEntity]), TeamModule],
  controllers: [CanvasTemplateController],
  providers: [CanvasTemplateService],
  exports: [CanvasTemplateService],
})
export class CanvasTemplateModule {}
