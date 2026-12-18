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

import { SunoMoodEntity } from './entity/suno_mood.entity';
import { SunoMoodService } from './service/sunoMood.service';
import { sunoMoodController } from './controller/sunoMood.controller';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([SunoMoodEntity, UserEntity])],
  controllers: [sunoMoodController],
  providers: [SunoMoodService, RedisCacheService],
  exports: [SunoMoodService],
})
export class SunoMoodModule {}
