import { Module } from '@nestjs/common';
import { ShowcaseController } from './showcase.controller';
import { ShowcaseService } from './showcase.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShowcaseEntity } from '@/modules/showcase/showcase.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ShowcaseEntity])],
  controllers: [ShowcaseController],
  providers: [ShowcaseService],
  exports: [ShowcaseService],
})
export class ShowcaseModule {}
