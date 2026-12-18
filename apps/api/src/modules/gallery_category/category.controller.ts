import { CreateContentCategoryDto, UpdateContentCategoryDto } from '@/common/dto/contentManagement.dto';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
// src/category/category.controller.ts
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards, ParseIntPipe } from '@nestjs/common';
import { GalleryCategoryService } from './category.service';
import { GalleryCategoryEntity } from './category.entity';
import { ApiOperation, ApiResponse, ApiTags, ApiBody } from '@nestjs/swagger';

@ApiTags('图库分类')
@Controller('galleryCategories')
export class GalleryCategoryController {
  constructor(private readonly GalleryCategoryService: GalleryCategoryService) {}

  @Get()
  @ApiOperation({ summary: '获取所有分类' })
  @ApiResponse({ status: 200, type: [GalleryCategoryEntity] })
  findAll(): Promise<GalleryCategoryEntity[]> {
    return this.GalleryCategoryService.findAll();
  }

  @Get('/admin')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '管理端获取所有分类' })
  @ApiResponse({ status: 200, type: [GalleryCategoryEntity] })
  adminFindAll(): Promise<GalleryCategoryEntity[]> {
    return this.GalleryCategoryService.adminFindAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '按ID获取某个分类' })
  @ApiResponse({ status: 200, type: GalleryCategoryEntity })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<GalleryCategoryEntity> {
    return this.GalleryCategoryService.findOne(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '创建新分类' })
  @ApiBody({ type: GalleryCategoryEntity })
  @ApiResponse({ status: 201, description: '创建分类成功', type: GalleryCategoryEntity })
  create(@Body() category: CreateContentCategoryDto): Promise<GalleryCategoryEntity> {
    return this.GalleryCategoryService.create(category);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '更新某个分类' })
  @ApiResponse({ status: 200, description: '更新分类成功' })
  update(@Param('id', ParseIntPipe) id: number, @Body() category: UpdateContentCategoryDto): Promise<void> {
    return this.GalleryCategoryService.update(id, category);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '删除某个分类' })
  @ApiResponse({ status: 200, description: '删除分类成功' })
  delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.GalleryCategoryService.delete(id);
  }
}
