import { ChatgptService } from '@/modules/chatgpt/chatgpt.service';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { chatToolEntity } from '../entity/chatTool.entity';
import type { Request } from 'express';

import { Sleep, getRandomFileName } from '@/common/utils';
import Utils from '../common/utils';
import { GlobalConfigService } from '@/modules/globalConfig/globalConfig.service';
import { UploadService } from '@/modules/upload/upload.service';
import type { chatToolAnswerDTO, chatToolFindDto } from '../dto/chatTool.dto';

import { CategoryEntity } from '@/modules/category/category.entity';

type chatToolEntityPartialType = Partial<chatToolEntity>;

@Injectable()
export class chatToolService {
  constructor(
    @InjectRepository(chatToolEntity)
    private readonly chatToolEntity: Repository<chatToolEntity>,
    @InjectRepository(CategoryEntity)
    private readonly categoryEntity: Repository<CategoryEntity>,
    private readonly globalConfigService: GlobalConfigService,
    private readonly uploadService: UploadService,
    private readonly chatgptService: ChatgptService,
  ) {}

  getEntity() {
    return this.chatToolEntity;
  }

  async categoryList() {
    // 联表查分类然后把所有分类下的工具都查出来
    const categoryBuilder = this.categoryEntity.createQueryBuilder('category');
    categoryBuilder.leftJoinAndSelect('category.chatTools', 'chat_tool');
    categoryBuilder.andWhere('category.status = :status', { status: 1 });
    categoryBuilder.andWhere('category.type = :type', { type: 'chatTool' });
    const categories = await categoryBuilder.getMany();
    return categories;
  }

  async list(query: chatToolFindDto) {
    const { page = 1, pageSize = 10, title, categoryId, status } = query;
    const builder = this.chatToolEntity.createQueryBuilder('chat_tool').addOrderBy('chat_tool.sort', 'DESC');
    builder.leftJoinAndSelect('chat_tool.category', 'category');

    title && builder.andWhere('title like :title', { title: `%${title}%` });
    categoryId && builder.andWhere('categoryId = :categoryId', { categoryId });
    if (typeof status == 'number' || typeof status == 'string') {
      builder.andWhere('chat_tool.status = :status', { status });
    }

    const [list, total] = await builder
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return { list, total };
  }

  async Answers(opts: chatToolAnswerDTO, req: any, res: any) {
    res.on('close', () => {
      Logger.debug(`[SearchService] 流关闭`);
      res.end();
    });
    const { model, chatToolId, question } = opts;
    res.setHeader('Content-type', 'application/octet-stream; charset=utf-8');
    const chatTool = await this.chatToolEntity.findOne({
      where: {
        id: chatToolId,
      },
    });
    if (!chatTool) {
      throw new HttpException('创作工具不存在', HttpStatus.BAD_REQUEST);
    }
    const { comment, randomAttribute, wordAttribute, topicAttribute } = chatTool;
    let prompt = comment;
    const questionKeys = Object.keys(question);
    const questionValues = Object.values(question);
    questionKeys.forEach((key, index) => {
      prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), questionValues[index]);
    });
    console.log('prompt', prompt);
    const resp = await this.chatgptService.chatProcess(
      {
        prompt,
        model,
        options: {
          model,
          usingNetwork: true,
        },
      },
      req,
      undefined,
      (chat) => {
        Logger.debug(`[SearchService text]: ${chat}`);
        const str = JSON.stringify({
          chat,
        });
        res.write(`\n${str}`);
      },
      {
        axiosData: {
          temperature: randomAttribute,
          frequency_penalty: wordAttribute,
          presence_penalty: topicAttribute,
        },
      },
    );
    res.end();
  }
}
