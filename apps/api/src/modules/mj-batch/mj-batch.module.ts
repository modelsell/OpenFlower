import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MjBatchController } from './mj-batch.controller';
import { MjBatchService } from './mj-batch.service';
import { MjBatchTaskEntity } from './entities/mj-batch-task.entity';
import { MjBatchSubTaskEntity } from './entities/mj-batch-sub-task.entity';
import { GlobalConfigModule } from '../globalConfig/globalConfig.module';

@Module({
  imports: [TypeOrmModule.forFeature([MjBatchTaskEntity, MjBatchSubTaskEntity]), GlobalConfigModule],
  controllers: [MjBatchController],
  providers: [MjBatchService],
  exports: [MjBatchService],
})
export class MjBatchModule {}
