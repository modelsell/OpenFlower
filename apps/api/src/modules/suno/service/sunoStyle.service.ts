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
import { SunoStyleEntity } from '../entity/suno_style.entity';
import type { sunoStyleAddDto, sunoStyleUpdateDto } from '../dto/sunoStyle.dto';

@Injectable()
export class SunoStyleService {
  constructor(
    @InjectRepository(SunoStyleEntity)
    private readonly SunoStyleEntity: Repository<SunoStyleEntity>,
    @InjectRepository(UserEntity)
    private readonly userEntity: Repository<UserEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly badwordsService: BadwordsService,
    private readonly userBalanceService: UserBalanceService,
    private readonly uploadService: UploadService,
  ) {}

  getEntity() {
    return this.SunoStyleEntity;
  }

  async addSunoStyle(body: sunoStyleAddDto) {
    return await this.SunoStyleEntity.save(body);
  }

  async UpdateSunoStyle(body: sunoStyleUpdateDto) {
    return this.SunoStyleEntity.update(body.id, body);
  }

  async getStyleList() {
    const queryBuild = this.SunoStyleEntity.createQueryBuilder('suno_style');
    return await queryBuild.orderBy('suno_style.id', 'DESC').getMany();
  }

  async del(id: number) {
    return await this.SunoStyleEntity.delete(id);
  }
}
