import { Module } from '@nestjs/common';
import { GalleryCategoryController } from './category.controller';
import { GalleryCategoryService } from './category.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GalleryCategoryEntity } from '@/modules/gallery_category/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GalleryCategoryEntity])],
  controllers: [GalleryCategoryController],
  providers: [GalleryCategoryService],
  exports: [GalleryCategoryService],
})
export class GalleryCategoryModule {}
