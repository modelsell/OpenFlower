import { Module } from '@nestjs/common';
import { ThesaurusController } from './thesaurus.controller';
import { ThesaurusService } from './thesaurus.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThesaurusEntity } from '@/modules/thesaurus/thesaurus.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ThesaurusEntity])],
  controllers: [ThesaurusController],
  providers: [ThesaurusService],
  exports: [ThesaurusService],
})
export class ThesaurusModule {}
