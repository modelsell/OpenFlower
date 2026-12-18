import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AbortInterceptor } from '@/common/interceptors/abort.interceptor';
import { ModelsellRequestContextInterceptor } from './modules/modelsell/modelsell-request-context.interceptor';
import { DatabaseModule } from './modules/database/database.module';
import database from './config/database';
import jwt from './config/jwt';
import mailer from './config/mailer';
import redis from './config/redis';
import cos from './config/cos';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { MailerModule } from './modules/mailer/mailer.module';
import { VerificationModule } from './modules/verification/verification.module';
import { ChatgptModule } from './modules/chatgpt/chatgpt.module';
import { CramiModule } from './modules/crami/crami.module';
import { UserBalanceModule } from './modules/userBalance/userBalance.module';
import { ChatLogModule } from './modules/chatLog/chatLog.module';
import { UploadModule } from './modules/upload/upload.module';
import { DrawModule } from './modules/draw/draw.module';
import { RedisCacheModule } from './modules/redisCache/redisCache.module';
import { GlobalConfigModule } from './modules/globalConfig/globalConfig.module';
import { StatisticModule } from './modules/statistic/statistic.module';
import { BadwordsModule } from './modules/badwords/badwords.module';
import { AutoreplyModule } from './modules/autoreply/autoreply.module';
import { AppModule as ApplicationModule } from './modules/app/app.module';
import { PayModule } from './modules/pay/pay.module';
import { OrderModule } from './modules/order/order.module';
import { FanyiModule } from './modules/fanyi/fanyi.module';
import { TaskModule } from './modules/task/task.module';
import { QueueModule } from './modules/queue/queue.module';
import { MidjourneyModule } from './modules/midjourney/midjourney.module';
import { ChatGroupModule } from './modules/chatGroup/chatGroup.module';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { SalesModule } from './modules/sales/sales.module';
import { SigninModule } from './modules/signin/signin.module';
import { MenuModule } from './modules/menu/menu.module';
import { ModelsModule } from './modules/models/models.module';
import { SunoModule } from '@/modules/suno/suno.module';
import { ThesaurusModule } from '@/modules/thesaurus/thesaurus.module';
import { ShowcaseModule } from '@/modules/showcase/showcase.module';
import { ShowcasecateModule } from '@/modules/showcasecate/showcasecate.module';
import { CategoryModule } from '@/modules/category/category.module';
import { GalleryCategoryModule } from '@/modules/gallery_category/category.module';
import { ModelCategoryModule } from '@/modules/model_category/category.module';
import { NoticeBoardModule } from './modules/notice-board/notice-board.module';
import { PicWishModule } from '@/modules/pic-wish/pic-wish.module';
import { VideoEnhanceModule } from '@/modules/video-enhance/video-enhance.module';
import { MenuCateModule } from './modules/menu_cate/menu_cate.module';
import { lumaVideoModule } from './modules/lumaVideo/module/lumaVideo.module';

import { SunoStyleModule } from './modules/suno/sunoStyle.module';
import { SunoMoodModule } from './modules/suno/sunoMood.module';

// relicate
import { replicateModule } from './modules/replicate/module/relicate.module';

// chatTool
import { chatToolModule } from './modules/chatTool/module/chatTool.module';

import { ModelingModule } from './modules/modeling/module/modeling.module';

// OpenFlower application modules

import { MjBatchModule } from './modules/mj-batch/mj-batch.module';
import { ProjectModule } from './modules/project/project.module';
import { CanvasModule } from './modules/canvas/canvas.module';
import { TeamModule } from './modules/team/team.module';
import { ModelsellModule } from './modules/modelsell/modelsell.module';
import { TaskCancelModule } from './modules/taskCancel/taskCancel.module';
import { CanvasShowcaseModule } from './modules/canvas-showcase/canvas-showcase.module';
import { CanvasTagsModule } from './modules/canvasTags/canvasTags.module';
import { CanvasTemplateModule } from './modules/canvasTemplate/canvasTemplate.module';
import { MarketingModule } from './modules/marketing/marketing.module';
import { SocialTaskModule } from './modules/socialTask/socialTask.module';
import { ActivationCodeModule } from './modules/activationCode/activationCode.module';
import { ModelDisplayConfigModule } from './modules/modelDisplayConfig/modelDisplayConfig.module';
import { CustomChatCredentialModule } from './modules/customChatCredential/customChatCredential.module';
import { AudioModule } from './modules/audio/audio.module';

@Global()
@Module({
  imports: [
    CustomChatCredentialModule,
    AudioModule,
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ database, jwt, mailer, redis, cos })] }),
    chatToolModule,
    replicateModule,
    SunoStyleModule,
    SunoMoodModule,
    lumaVideoModule,
    MenuCateModule,
    DatabaseModule,
    UserModule,
    AuthModule,
    MailerModule,
    VerificationModule,
    ChatgptModule,
    CramiModule,
    UserBalanceModule,
    ChatLogModule,
    UploadModule,
    DrawModule,
    RedisCacheModule,
    GlobalConfigModule,
    StatisticModule,
    BadwordsModule,
    AutoreplyModule,
    ApplicationModule,
    PayModule,
    OrderModule,
    FanyiModule,
    TaskModule,
    QueueModule,
    MidjourneyModule,
    ChatGroupModule,
    SalesModule,
    SigninModule,
    MenuModule,
    ModelsModule,
    SunoModule,
    ThesaurusModule,
    ShowcaseModule,
    ShowcasecateModule,
    CategoryModule,
    GalleryCategoryModule,
    ModelCategoryModule,
    NoticeBoardModule,
    PicWishModule,
    VideoEnhanceModule,
    ModelingModule,
    MjBatchModule,
    ProjectModule,
    CanvasModule,
    TeamModule,
    ModelsellModule,
    TaskCancelModule,
    CanvasShowcaseModule,
    CanvasTagsModule,
    CanvasTemplateModule,
    MarketingModule,
    SocialTaskModule,
    ActivationCodeModule,
    ModelDisplayConfigModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: ModelsellRequestContextInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AbortInterceptor,
    },
  ],
})
export class AppModule {}
