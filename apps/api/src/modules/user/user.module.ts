import { VerifycationEntity } from './../verification/verifycation.entity';
import { VerificationService } from './../verification/verification.service';
import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UserEntity } from './user.entity';
import { UserBalanceService } from '../userBalance/userBalance.service';
import { BalanceEntity } from '../userBalance/balance.entity';
import { AccountLogEntity } from '../userBalance/accountLog.entity';
import { ConfigEntity } from '../globalConfig/config.entity';
import { CramiPackageEntity } from '../crami/cramiPackage.entity';
import { WhiteListEntity } from '../chatgpt/whiteList.entity';
import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { SalesUsersEntity } from '../sales/salesUsers.entity';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { ChatLogEntity } from '../chatLog/chatLog.entity';
import { ChatGroupEntity } from '../chatGroup/chatGroup.entity';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';
import { SalesService } from '../sales/sales.service';
import { SalesRecordsEntity } from '../sales/salesRecords.entity';
import { SalesOrderEntity } from '../sales/salesOrder.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      VerifycationEntity,
      BalanceEntity,
      AccountLogEntity,
      ConfigEntity,
      CramiPackageEntity,
      WhiteListEntity,
      UserBalanceEntity,
      SalesUsersEntity,
      ChatLogEntity,
      ChatGroupEntity,
      MidjourneyEntity,
      BalanceLogEntity,
      SalesRecordsEntity,
      SalesOrderEntity,
    ]),
  ],
  controllers: [UserController],
  providers: [UserService, VerificationService, UserBalanceService, RedisCacheService, SalesService],
  exports: [UserService],
})
export class UserModule {}
