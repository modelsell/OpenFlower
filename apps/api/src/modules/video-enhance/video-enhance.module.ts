import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VideoEnhanceController } from './video-enhance.controller';
import { VideoEnhanceService } from './video-enhance.service';
import { CanvasEntity } from '@/modules/canvas/canvas.entity';
import { UploadModule } from '@/modules/upload/upload.module';
import { UserBalanceModule } from '@/modules/userBalance/userBalance.module';
import { GlobalConfigModule } from '@/modules/globalConfig/globalConfig.module';
import { TeamModule } from '@/modules/team/team.module';
import { UserConcurrencyModule } from '@/modules/concurrency/userConcurrency.module';

@Module({
  imports: [TypeOrmModule.forFeature([CanvasEntity]), UploadModule, UserBalanceModule, GlobalConfigModule, TeamModule, UserConcurrencyModule],
  controllers: [VideoEnhanceController],
  providers: [VideoEnhanceService],
  exports: [VideoEnhanceService],
})
export class VideoEnhanceModule {}
