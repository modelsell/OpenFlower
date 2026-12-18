import { Module } from '@nestjs/common';
import { ShowcasecateController } from './showcasecate.controller';
import { ShowcasecateService } from './showcasecate.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShowcasecateEntity } from '@/modules/showcasecate/showcasecate.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ShowcasecateEntity])],
  controllers: [ShowcasecateController],
  providers: [ShowcasecateService],
  exports: [ShowcasecateService],
})
export class ShowcasecateModule {}
