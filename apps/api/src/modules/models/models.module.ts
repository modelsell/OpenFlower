import { Global, Module } from '@nestjs/common';
import { ModelsController } from './models.controller';
import { ModelsService } from './models.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModelsEntity } from './models.entity';
import { ModelCategoryEntity } from '@/modules/model_category/category.entity';
import { ModelCategoryService } from '@/modules/model_category/category.service';
import { ModelDisplayConfigModule } from '../modelDisplayConfig/modelDisplayConfig.module';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ModelsEntity, ModelCategoryEntity]), ModelDisplayConfigModule],
  controllers: [ModelsController],
  providers: [ModelsService, ModelCategoryService],
  exports: [ModelsService],
})
export class ModelsModule {}
