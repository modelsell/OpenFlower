import { Global, Module } from '@nestjs/common';
import { SunoController } from './suno.controller';
import { SunoService } from './suno.service';
import { SunoEntity } from './suno.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { UserEntity } from '@/modules/user/user.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([SunoEntity, UserEntity])],
  controllers: [SunoController],
  providers: [SunoService, RedisCacheService],
  exports: [SunoService],
})
export class SunoModule {}
