import { CreateContentCategoryDto, UpdateContentCategoryDto } from '@/common/dto/contentManagement.dto';
// src/category/category.controller.ts
import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards, ParseIntPipe } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CategoryEntity } from './category.entity';
import { ApiOperation, ApiResponse, ApiTags, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { categoryAddDto, categoryUpdateDto } from './dto/category.dto';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';

@ApiTags('词库分类')
@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post('/admin_chatool_add')
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '添加聊天工具分类' })
  async chatAdd(@Body() category: categoryAddDto) {
    category.type = 'chatTool';
    return await this.categoryService.create(category);
  }
  @Get('/admin_chatool_list')
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取聊天工具分类列表' })
  async chatList() {
    return await this.categoryService.querys('chatTool');
  }
  @Get('/chat_chatool_list')
  @ApiOperation({ summary: '获取聊天工具分类列表' })
  @ApiBearerAuth()
  async chats() {
    return await this.categoryService.querys('chatTool');
  }

  @Put('/admin_chatool_put')
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '更新聊天工具分类列表' })
  async chatPut(@Body() category: categoryUpdateDto) {
    const entity = this.categoryService.getEntity();
    return await entity.update(
      {
        id: category.id,
      },
      { name: category.name, sort: category.sort },
    );
  }

  @Get()
  @ApiOperation({ summary: '获取所有分类' })
  @ApiResponse({ status: 200, type: [CategoryEntity] })
  findAll(): Promise<CategoryEntity[]> {
    return this.categoryService.findAll();
  }

  @Get('/admin')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '管理端获取所有分类' })
  @ApiResponse({ status: 200, type: [CategoryEntity] })
  adminFindAll(): Promise<CategoryEntity[]> {
    return this.categoryService.adminFindAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '按ID获取某个分类' })
  @ApiResponse({ status: 200, type: CategoryEntity })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<CategoryEntity> {
    return this.categoryService.findOne(id);
  }

  @Post()
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '创建新分类' })
  @ApiBody({ type: CategoryEntity })
  @ApiResponse({ status: 201, description: '创建分类成功', type: CategoryEntity })
  create(@Body() category: CreateContentCategoryDto): Promise<CategoryEntity> {
    return this.categoryService.create(category);
  }

  @Put(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '更新某个分类' })
  @ApiResponse({ status: 200, description: '更新分类成功' })
  update(@Param('id', ParseIntPipe) id: number, @Body() category: UpdateContentCategoryDto): Promise<void> {
    return this.categoryService.update(id, category);
  }

  @Delete(':id')
  @UseGuards(AdminAuthGuard)
  @ApiOperation({ summary: '删除某个分类' })
  @ApiResponse({ status: 200, description: '删除分类成功' })
  delete(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.categoryService.delete(id);
  }

}
