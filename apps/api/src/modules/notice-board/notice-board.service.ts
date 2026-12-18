import { Injectable } from '@nestjs/common';
import { CreateNoticeBoardDto } from './dto/create-notice-board.dto';
import { UpdateNoticeBoardDto } from './dto/update-notice-board.dto';
import { NoticeBoardEntity } from '@/modules/notice-board/entities/notice-board.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { formatCreateOrUpdateDate } from '@/common/utils';

@Injectable()
export class NoticeBoardService {
  constructor(
    @InjectRepository(NoticeBoardEntity)
    private readonly noticeBoardEntity: Repository<NoticeBoardEntity>,
  ) {}
  async create(createNoticeBoardDto: CreateNoticeBoardDto) {
    if (await this.noticeBoardEntity.findOne({ where: { title: createNoticeBoardDto.title }, select: { id: true } })) {
      return '标题已存在！';
    }
    return this.noticeBoardEntity.save(createNoticeBoardDto);
  }

  async findAll(params) {
    const { page = 1, size = 30 } = params;
    const [rows, count] = await this.noticeBoardEntity.findAndCount({
      order: { order: 'DESC' },
      take: size,
      skip: (page - 1) * size,
    });
    const data: any = { rows: formatCreateOrUpdateDate(rows), count, page };
    return data;
  }

  findOne(id: number) {
    return this.noticeBoardEntity.findOne({ where: { id } });
  }

  async update(id: number, updateNoticeBoardDto: UpdateNoticeBoardDto) {
    if (await this.noticeBoardEntity.findOne({ where: { title: updateNoticeBoardDto.title, id: Not(id) }, select: { id: true } })) {
      return '标题已存在！';
    }
    return this.noticeBoardEntity.update(id, updateNoticeBoardDto);
  }

  remove(id: number) {
    return this.noticeBoardEntity.delete(id);
  }
}
