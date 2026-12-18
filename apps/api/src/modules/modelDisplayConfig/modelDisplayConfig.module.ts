import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModelDisplayConfigController } from './modelDisplayConfig.controller';
import { ModelDisplayConfigEntity } from './modelDisplayConfig.entity';
import { ModelDisplayConfigService } from './modelDisplayConfig.service';

@Module({
  imports: [TypeOrmModule.forFeature([ModelDisplayConfigEntity])],
  controllers: [ModelDisplayConfigController],
  providers: [ModelDisplayConfigService],
  exports: [ModelDisplayConfigService],
})
export class ModelDisplayConfigModule {}
