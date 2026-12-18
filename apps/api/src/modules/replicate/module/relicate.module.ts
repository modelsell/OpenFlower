import { replicateEntity } from './../entity/relicate.entity';
import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { replicateService } from '../service/relicate.service';
import { replicateController } from '../replicate.controller';
import { UploadService } from '@/modules/upload/upload.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([replicateEntity])],
  controllers: [replicateController],
  providers: [replicateService, UploadService],
  exports: [replicateService],
})
export class replicateModule {}
