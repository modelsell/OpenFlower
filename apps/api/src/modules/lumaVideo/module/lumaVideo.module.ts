import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { lumaVideoEntity } from '../entity/lumaVideo.entity';
import { lumaVideoService } from '../service/lumaVideo.service';
import { lumaVideoController } from '../lumaVideo.controller';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([lumaVideoEntity])],
  controllers: [lumaVideoController],
  providers: [lumaVideoService],
  exports: [lumaVideoService],
})
export class lumaVideoModule {}
