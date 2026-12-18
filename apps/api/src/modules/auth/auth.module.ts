import { Global, Module } from '@nestjs/common';
import { TurnstileGuard } from './turnstile.guard';
import { TurnstileRiskService } from './turnstile-risk.service';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from '@/common/auth/jwt.strategy';
import { JwtAuthGuard } from 'src/common/auth/jwtAuth.guard';
import { VerificationService } from '../verification/verification.service';
import { VerifycationEntity } from '../verification/verifycation.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceEntity } from '../userBalance/balance.entity';
import { AccountLogEntity } from '../userBalance/accountLog.entity';
import { ConfigEntity } from '../globalConfig/config.entity';
import { CramiPackageEntity } from '../crami/cramiPackage.entity';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { RedisCacheModule } from '../redisCache/redisCache.module';
import { UserBalanceEntity } from '../userBalance/userBalance.entity';
import { SalesUsersEntity } from '../sales/salesUsers.entity';
import { UserEntity } from '../user/user.entity';
import { WhiteListEntity } from '../chatgpt/whiteList.entity';
import { UserBalanceService } from '../userBalance/userBalance.service';
import { ChatLogEntity } from '../chatLog/chatLog.entity';
import { ChatGroupEntity } from '../chatGroup/chatGroup.entity';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { BalanceLogEntity } from '../userBalance/balanceLog.entity';
import { SalesService } from '../sales/sales.service';
import { SalesRecordsEntity } from '../sales/salesRecords.entity';
import { SalesOrderEntity } from '../sales/salesOrder.entity';
import { ActivationCodeModule } from '../activationCode/activationCode.module';

import { GoogleStrategy } from './google.strategy';
import { googleOAuthEnabled } from '@/config/runtime-security';
import { ModelsellIdentityEntity } from './modelsell-identity.entity';
import { ModelsellSsoService } from './modelsell-sso.service';
import { ModelsellSsoStateEntity } from './modelsell-sso-state.entity';

@Global()
@Module({
  imports: [
    UserModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: async (configService: ConfigService) => configService.get('jwt'),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([
      VerifycationEntity,
      BalanceEntity,
      AccountLogEntity,
      ConfigEntity,
      CramiPackageEntity,
      UserBalanceEntity,
      SalesUsersEntity,
      UserEntity,
      WhiteListEntity,
      ChatLogEntity,
      ChatGroupEntity,
      MidjourneyEntity,
      BalanceLogEntity,
      SalesRecordsEntity,
      SalesOrderEntity,
      ModelsellIdentityEntity,
      ModelsellSsoStateEntity,
    ]),
    RedisCacheModule,
    ActivationCodeModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TurnstileGuard,
    TurnstileRiskService,
    ...(googleOAuthEnabled() ? [GoogleStrategy] : []),
    JwtStrategy,
    JwtAuthGuard,
    VerificationService,
    UserBalanceService,
    RedisCacheService,
    SalesService,
    ModelsellSsoService,
  ],
  exports: [AuthService],
})
export class AuthModule {}
