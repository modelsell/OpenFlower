import { Module } from '@nestjs/common';
import { StatisticController } from './statistic.controller';
import { StatisticService } from './statistic.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../user/user.entity';
import { ChatLogEntity } from '../chatLog/chatLog.entity';
import { ConfigEntity } from '../globalConfig/config.entity';
import { OrderEntity } from '../order/order.entity';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { lumaVideoEntity } from '../lumaVideo/entity/lumaVideo.entity';
import { CramiPackageEntity } from '../crami/cramiPackage.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';
import { AccountLogEntity } from '../userBalance/accountLog.entity';
import { replicateEntity } from '../replicate/entity/relicate.entity';
import { SunoEntity } from '../suno/suno.entity';
import { ModelingEntity } from '../modeling/entity/modeling.entity';
import { RedisCacheModule } from '../redisCache/redisCache.module';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, ChatLogEntity, ConfigEntity, OrderEntity, MidjourneyEntity, lumaVideoEntity, CramiPackageEntity, BalanceLogEntity, AccountLogEntity, replicateEntity, SunoEntity, ModelingEntity])],
  controllers: [StatisticController],
  providers: [StatisticService],
})
export class StatisticModule { }
