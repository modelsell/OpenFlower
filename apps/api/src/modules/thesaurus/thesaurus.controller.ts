import { CreateThesaurusDto, UpdateThesaurusDto } from '@/common/dto/contentManagement.dto';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
// src/thesaurus/thesaurus.controller.ts
import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ThesaurusService } from './thesaurus.service';
import { ThesaurusEntity } from './thesaurus.entity';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@Controller('thesaurus')
@ApiTags('词库')
@ApiBearerAuth()
export class ThesaurusController {
  constructor(private readonly thesaurusService: ThesaurusService) {}

  @Get()
  @ApiOperation({ summary: '获取所有词汇' })
  @ApiResponse({ status: 200, description: '成功获取词汇列表' })
  findAll(@Query() params: any) {
    return this.thesaurusService.findAll(params, 1);
  }

  @Get('/admin')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '管理端获取所有词汇' })
  @ApiResponse({ status: 200, description: '成功获取词汇列表' })
  adminFindAll(@Query() params: any) {
    return this.thesaurusService.findAll(params);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取指定词汇' })
  @ApiResponse({ status: 200, description: '成功获取词汇' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ThesaurusEntity> {
    return this.thesaurusService.findOne(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '创建新词汇' })
  @ApiResponse({ status: 200, description: '成功创建新词汇' })
  create(@Body() thesaurusData: CreateThesaurusDto): Promise<ThesaurusEntity> {
    return this.thesaurusService.create(thesaurusData);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '更新词汇' })
  @ApiResponse({ status: 200, description: '成功更新词汇' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() thesaurusData: UpdateThesaurusDto): Promise<void> {
    await this.thesaurusService.update(id, thesaurusData);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '删除词汇' })
  @ApiResponse({ status: 200, description: '成功删除词汇' })
  delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.thesaurusService.delete(id);
  }
}
