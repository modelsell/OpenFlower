import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { chatToolEntity } from '../entity/chatTool.entity';
import { chatToolService } from '../service/chatTool.service';
import { chatToolController } from '../chatTool.controller';

import { CategoryEntity } from '@/modules/category/category.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([chatToolEntity, CategoryEntity])],
  controllers: [chatToolController],
  providers: [chatToolService],
  exports: [chatToolService],
})
export class chatToolModule {}
