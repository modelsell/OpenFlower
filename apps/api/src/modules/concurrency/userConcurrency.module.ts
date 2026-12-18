import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MidjourneyEntity } from '@/modules/midjourney/midjourney.entity';
import { SunoEntity } from '@/modules/suno/suno.entity';
import { lumaVideoEntity } from '@/modules/lumaVideo/entity/lumaVideo.entity';
import { replicateEntity } from '@/modules/replicate/entity/relicate.entity';
import { UserConcurrencyService } from './userConcurrency.service';
import { GlobalConfigModule } from '@/modules/globalConfig/globalConfig.module';
import { UserBalanceModule } from '@/modules/userBalance/userBalance.module';
import { RedisCacheModule } from '@/modules/redisCache/redisCache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MidjourneyEntity, SunoEntity, lumaVideoEntity, replicateEntity]),
    RedisCacheModule,
    GlobalConfigModule,
    UserBalanceModule,
  ],
  providers: [UserConcurrencyService],
  exports: [UserConcurrencyService],
})
export class UserConcurrencyModule {}
