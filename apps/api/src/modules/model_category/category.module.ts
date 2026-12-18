import { Module } from '@nestjs/common';
import { ModelCategoryController } from './category.controller';
import { ModelCategoryService } from './category.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModelCategoryEntity } from '@/modules/model_category/category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ModelCategoryEntity])],
  controllers: [ModelCategoryController],
  providers: [ModelCategoryService],
  exports: [ModelCategoryService],
})
export class ModelCategoryModule {}
