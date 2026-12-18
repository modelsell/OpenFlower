import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SocialTaskController } from './socialTask.controller';
import { SocialTaskService } from './socialTask.service';
import { SocialTaskEntity } from './socialTask.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';
import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { UserBalanceModule } from '../userBalance/userBalance.module';

@Module({
  imports: [TypeOrmModule.forFeature([SocialTaskEntity, BalanceLogEntity, UserBalanceEntity]), UserBalanceModule],
  controllers: [SocialTaskController],
  providers: [SocialTaskService],
  exports: [SocialTaskService],
})
export class SocialTaskModule {}
