import { Module } from '@nestjs/common';
import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';
import { BullModule } from '@nestjs/bull';
import { ModelingQueueProcessor, QueueProcessor, RelicateQueueProcessor, SunoQueueProcessor } from './queue.process';
import { MidjourneyEntity } from '@/modules/midjourney/midjourney.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CanvasEntity } from '@/modules/canvas/canvas.entity';
import { TeamModule } from '../team/team.module';
import { UserConcurrencyModule } from '@/modules/concurrency/userConcurrency.module';
import { ModelDisplayConfigModule } from '@/modules/modelDisplayConfig/modelDisplayConfig.module';

import { LumaQueueProcessor } from './queue.process';

@Module({
  imports: [
    BullModule.registerQueueAsync(
      ...['MODELING', 'MJDRAW', 'SUNO', 'LUMA', 'RELICATE'].map((name) => ({
        name,
        useFactory: () => ({
          redis: {
            host: process.env.REDIS_HOST,
            port: Number(process.env.REDIS_PORT),
            username: process.env.REDIS_USERNAME || process.env.REDIS_USER || undefined,
            ...(process.env.REDIS_PASSWORD ? { password: process.env.REDIS_PASSWORD } : {}),
          },
        }),
      })),
    ),
    TypeOrmModule.forFeature([MidjourneyEntity, CanvasEntity]),
    TeamModule,
    UserConcurrencyModule,
    ModelDisplayConfigModule,
  ],
  controllers: [QueueController],
  providers: [
    QueueService,
    QueueProcessor,
    SunoQueueProcessor,
    LumaQueueProcessor,
    RelicateQueueProcessor,
    ModelingQueueProcessor,
  ],
})
export class QueueModule {}
