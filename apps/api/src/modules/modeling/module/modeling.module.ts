import { Global, Module } from '@nestjs/common';
import { ModelingController } from '../modeling.controller';
import { ModelingService } from '../service/modeling.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModelingEntity } from '../entity/modeling.entity';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ModelingEntity])],
  controllers: [ModelingController],
  providers: [ModelingService],
  exports: [ModelingService],
})
export class ModelingModule {}
