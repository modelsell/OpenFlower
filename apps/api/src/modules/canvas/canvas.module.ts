import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CanvasEntity } from './canvas.entity';
import { CanvasShareMemberEntity } from './canvasShareMember.entity';
import { CanvasShowcaseEntity } from './canvas_showcase.entity';
import { TeamMemberEntity } from '../team/teamMember.entity';
import { UserEntity } from '../user/user.entity';
import { MediaTaskProgressService } from './mediaTaskProgress.service';
import { CanvasService } from './canvas.service';
import { CanvasController } from './canvas.controller';
import { CanvasAssetEntity } from './assets/canvasAsset.entity';
import { CanvasAssetsService } from './assets/canvasAssets.service';
import { CanvasAssetsController } from './assets/canvasAssets.controller';
import { TeamModule } from '../team/team.module';
import { CanvasCommentThreadEntity } from './comments/canvasCommentThread.entity';
import { CanvasCommentEntity } from './comments/canvasComment.entity';
import { CanvasCommentsService } from './comments/canvasComments.service';
import { CanvasSnapshotService } from './canvasSnapshot.service';
import { HocuspocusGateway } from './hocuspocus.gateway';
import { CanvasRedisSync } from '../canvasSync/redisStreams';
import { CanvasRedisConsumer } from '../canvasSync/consumer.service';
import { CanvasCommentsController } from './comments/canvasComments.controller';
import { UserBalanceModule } from '../userBalance/userBalance.module';
import { CanvasSnapshotEntity } from './canvasSnapshot.entity';
import { CanvasTagsEntity } from '../canvasTags/canvasTags.entity';
import { CanvasTagsModule } from '../canvasTags/canvasTags.module';
import { CanvasProjectEntity } from './canvasProject.entity';
import { CanvasProjectService } from './canvasProject.service';
import { CanvasProjectController } from './canvasProject.controller';
import { MidjourneyEntity } from '../midjourney/midjourney.entity';
import { lumaVideoEntity } from '../lumaVideo/entity/lumaVideo.entity';
import { SunoEntity } from '../suno/suno.entity';
import { ChatgptModule } from '../chatgpt/chatgpt.module';
import { ModelDisplayConfigModule } from '../modelDisplayConfig/modelDisplayConfig.module';
import { CanvasAgentController } from './agent/canvasAgent.controller';
import { CanvasAgentService } from './agent/canvasAgent.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      CanvasEntity,
      CanvasAssetEntity,
      CanvasShareMemberEntity,
      CanvasShowcaseEntity,
      TeamMemberEntity,
      UserEntity,
      CanvasCommentThreadEntity,
      CanvasCommentEntity,
      CanvasSnapshotEntity,
      CanvasTagsEntity,
      CanvasProjectEntity,
      MidjourneyEntity,
      lumaVideoEntity,
      SunoEntity,
    ]),
    TeamModule,
    UserBalanceModule,
    CanvasTagsModule,
    ChatgptModule,
    ModelDisplayConfigModule,
  ],
  controllers: [CanvasController, CanvasAssetsController, CanvasCommentsController, CanvasProjectController, CanvasAgentController],
  providers: [
    CanvasService,
    MediaTaskProgressService,
    CanvasAssetsService,
    CanvasCommentsService,
    HocuspocusGateway,
    CanvasRedisSync,
    CanvasRedisConsumer,
    CanvasSnapshotService,
    CanvasProjectService,
    CanvasAgentService,
  ],
  exports: [MediaTaskProgressService, CanvasService, CanvasAssetsService, CanvasCommentsService, CanvasRedisSync, CanvasSnapshotService, CanvasProjectService],
})
export class CanvasModule {}
