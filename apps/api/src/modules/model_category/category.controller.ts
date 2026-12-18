import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
// src/category/category.controller.ts
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ModelCategoryService } from './category.service';
import { ModelCategoryEntity } from './category.entity';
import { ApiOperation, ApiResponse, ApiTags, ApiBody } from '@nestjs/swagger';
import { CreateModelCategoryDto, UpdateModelCategoryDto } from './dto/category.dto';

@ApiTags('模型分类')
@Controller('modelCategories')
export class ModelCategoryController {
  constructor(private readonly ModelCategoryService: ModelCategoryService) {}

  @Get()
  @ApiOperation({ summary: '获取所有分类' })
  @ApiResponse({ status: 200, type: [ModelCategoryEntity] })
  findAll(): Promise<ModelCategoryEntity[]> {
    return this.ModelCategoryService.findAll();
  }

  @Get('/admin')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '管理端获取所有分类' })
  @ApiResponse({ status: 200, type: [ModelCategoryEntity] })
  adminFindAll(): Promise<ModelCategoryEntity[]> {
    return this.ModelCategoryService.adminFindAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '按ID获取某个分类' })
  @ApiResponse({ status: 200, type: ModelCategoryEntity })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ModelCategoryEntity> {
    return this.ModelCategoryService.findOne(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '创建新分类' })
  @ApiBody({ type: CreateModelCategoryDto })
  @ApiResponse({ status: 201, description: '创建分类成功', type: ModelCategoryEntity })
  create(@Body() category: CreateModelCategoryDto): Promise<ModelCategoryEntity> {
    return this.ModelCategoryService.create(category);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '更新某个分类' })
  @ApiResponse({ status: 200, description: '更新分类成功' })
  update(@Param('id', ParseIntPipe) id: number, @Body() category: UpdateModelCategoryDto): Promise<void> {
    return this.ModelCategoryService.update(id, category);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '删除某个分类' })
  @ApiResponse({ status: 200, description: '删除分类成功' })
  delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.ModelCategoryService.delete(id);
  }
}
