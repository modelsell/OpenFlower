import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivationCodeEntity } from './activationCode.entity';
import { ActivationCodeService } from './activationCode.service';
import { ActivationCodeController } from './activationCode.controller';
import { UserEntity } from '../user/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ActivationCodeEntity, UserEntity])],
  providers: [ActivationCodeService],
  controllers: [ActivationCodeController],
  exports: [ActivationCodeService],
})
export class ActivationCodeModule {}
