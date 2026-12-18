import { CreateShowcaseCategoryDto, UpdateShowcaseCategoryDto } from '@/common/dto/contentManagement.dto';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
// src/thesaurus/thesaurus.controller.ts
import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ShowcasecateService } from './showcasecate.service';
import { ShowcasecateEntity } from './showcasecate.entity';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@Controller('showcaseCate')
@ApiTags('商业案例分类')
@ApiBearerAuth()
export class ShowcasecateController {
  constructor(private readonly ShowcasecateService: ShowcasecateService) {}

  @Get()
  @ApiOperation({ summary: '获取所有词汇' })
  @ApiResponse({ status: 200, description: '成功获取词汇列表' })
  findAll(@Query() params: any) {
    return this.ShowcasecateService.findAll(params);
  }

  @Get('/admin')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '管理端获取所有词汇' })
  @ApiResponse({ status: 200, description: '成功获取词汇列表' })
  adminFindAll(@Query() params: any) {
    return this.ShowcasecateService.findAll(params);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取指定词汇' })
  @ApiResponse({ status: 200, description: '成功获取词汇' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ShowcasecateEntity> {
    return this.ShowcasecateService.findOne(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '创建新词汇' })
  @ApiResponse({ status: 200, description: '成功创建新词汇' })
  create(@Body() thesaurusData: CreateShowcaseCategoryDto): Promise<ShowcasecateEntity> {
    return this.ShowcasecateService.create(thesaurusData);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '更新词汇' })
  @ApiResponse({ status: 200, description: '成功更新词汇' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() thesaurusData: UpdateShowcaseCategoryDto): Promise<void> {
    await this.ShowcasecateService.update(id, thesaurusData);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '删除词汇' })
  @ApiResponse({ status: 200, description: '成功删除词汇' })
  delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.ShowcasecateService.delete(id);
  }
}
