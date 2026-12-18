import { Global, Module } from '@nestjs/common';
import { SunoController } from './suno.controller';
import { SunoService } from './suno.service';
import { SunoEntity } from './suno.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisCacheService } from '../redisCache/redisCache.service';
import { UserEntity } from '@/modules/user/user.entity';

import { SunoStyleEntity } from './entity/suno_style.entity';
import { SunoStyleService } from './service/sunoStyle.service';
import { SunoStyleController } from './controller/sunoStyle.controller';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([SunoStyleEntity, UserEntity])],
  controllers: [SunoStyleController],
  providers: [SunoStyleService, RedisCacheService],
  exports: [SunoStyleService],
})
export class SunoStyleModule {}
