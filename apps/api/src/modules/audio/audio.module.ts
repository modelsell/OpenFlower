import { PrivateAudioController } from './privateAudio.controller';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AudioController } from './audio.controller';
import { AudioModelEntity } from './audioModel.entity';
import { AudioModelService } from './audioModel.service';
import { AudioGenerationEntity } from './audioGeneration.entity';
import { AudioVoiceEntity } from './audioVoice.entity';
import { AudioMusicController } from './audioMusic.controller';
import { AudioMusicService } from './audioMusic.service';
import { AudioSettlementService } from './audioSettlement.service';

@Module({
  imports: [TypeOrmModule.forFeature([AudioModelEntity, AudioGenerationEntity, AudioVoiceEntity])],
  controllers: [PrivateAudioController, AudioController, AudioMusicController],
  providers: [AudioModelService, AudioMusicService, AudioSettlementService],
  exports: [AudioModelService],
})
export class AudioModule {}
