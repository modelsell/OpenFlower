import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { formatCreateOrUpdateDate } from '@/common/utils';
import { Request } from 'express';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { BadwordsService } from '@/modules/badwords/badwords.service';
import { In, Like, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UserBalanceService } from '@/modules/userBalance/userBalance.service';
import { UserEntity } from '@/modules/user/user.entity';
import { UploadService } from '@/modules/upload/upload.service';

import { SunoMoodAddDto, SunoMoodUpdateDto } from '../dto/sunoMood.dto';

import { SunoMoodEntity } from '../entity/suno_mood.entity';

@Injectable()
export class SunoMoodService {
  constructor(
    @InjectRepository(SunoMoodEntity)
    private readonly SunoMoodEntity: Repository<SunoMoodEntity>,
    @InjectRepository(UserEntity)
    private readonly userEntity: Repository<UserEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly badwordsService: BadwordsService,
    private readonly userBalanceService: UserBalanceService,
    private readonly uploadService: UploadService,
  ) {}

  getEntity() {
    return this.SunoMoodEntity;
  }

  async addsunoMood(body: SunoMoodAddDto) {
    return await this.SunoMoodEntity.save(body);
  }

  async UpdatesunoMood(body: SunoMoodUpdateDto) {
    return this.SunoMoodEntity.update(body.id, body);
  }

  async getMoodList() {
    const queryBuild = this.SunoMoodEntity.createQueryBuilder('suno_mood');
    return await queryBuild.orderBy('suno_mood.id', 'DESC').getMany();
  }

  async del(id: number) {
    return await this.SunoMoodEntity.delete(id);
  }
}
