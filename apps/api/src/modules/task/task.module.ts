import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { TaskService } from './task.service';
import { ScheduleModule } from '@nestjs/schedule';
import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';

@Module({
  imports: [ScheduleModule.forRoot(), TypeOrmModule.forFeature([UserBalanceEntity, BalanceLogEntity])],
  providers: [TaskService],
})
export class TaskModule {}
