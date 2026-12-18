import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { NoticeBoardService } from './notice-board.service';
import { CreateNoticeBoardDto } from './dto/create-notice-board.dto';
import { UpdateNoticeBoardDto } from './dto/update-notice-board.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SuperAuthGuard } from '@/common/auth/superAuth.guard';

@ApiTags('公告')
@Controller('noticeBoard')
export class NoticeBoardController {
  constructor(private readonly noticeBoardService: NoticeBoardService) {}

  @Post()
  @ApiOperation({ summary: '新增公告' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  create(@Body() createNoticeBoardDto: CreateNoticeBoardDto) {
    return this.noticeBoardService.create(createNoticeBoardDto);
  }

  @Get()
  @ApiOperation({ summary: '查询全部公告' })
  async findAll(@Query() params: any) {
    return this.noticeBoardService.findAll(params);
  }

  @Get(':id')
  @ApiOperation({ summary: '查询公告' })
  findOne(@Param('id') id: string) {
    return this.noticeBoardService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '更新公告' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  update(@Param('id') id: string, @Body() updateNoticeBoardDto: UpdateNoticeBoardDto) {
    return this.noticeBoardService.update(+id, updateNoticeBoardDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除公告' })
  @UseGuards(SuperAuthGuard)
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.noticeBoardService.remove(+id);
  }
}
