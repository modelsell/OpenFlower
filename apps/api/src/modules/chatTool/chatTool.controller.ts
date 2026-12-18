import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Body, Controller, Delete, Get, Header, Logger, Post, Put, Query, Req, Res, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { Request, Response } from 'express';

import { chatToolService } from './service/chatTool.service';
import { chatToolAddDto, type chatToolAnswerDTO, type chatToolFindDto, type chatToolUpdateDto } from './dto/chatTool.dto';

import { GlobalConfigService } from '../globalConfig/globalConfig.service';
import { CategoryService } from '../category/category.service';
import {} from '@/common/utils/';

@ApiTags('chat_tool')
@Controller('chat_tool')
export class chatToolController {
  constructor(private readonly chatToolService: chatToolService, private readonly globalConfigService: GlobalConfigService) {}

  @Post('/admin_add')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: '添加聊天工具' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async adminAdd(@Body() data: chatToolAddDto, @Req() req: Request) {
    const entiry = this.chatToolService.getEntity();
    const result = await entiry.save(data);
    return result;
  }

  @Put('/admin_put')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: '修改聊天工具' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async adminPut(@Body() data: chatToolUpdateDto, @Req() req: Request) {
    const entiry = this.chatToolService.getEntity();
    const builder = entiry.createQueryBuilder();
    delete (data as any).category;
    const result = await builder.update().set(data).where('id = :id', { id: data.id }).execute();
    // 更新时间
    await entiry.update(data.id, { updatedAt: new Date() });
    return result;
  }
  @Delete('/admin_del')
  @ApiOperation({ summary: '删除聊天工具' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async adminDel(@Query() data: { id: number }, @Req() req: Request) {
    const entiry = this.chatToolService.getEntity();
    const result = await entiry.delete(data.id);
    return result;
  }
  @Get('/admin_list')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: '查询聊天工具列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async adminList(@Query() query: chatToolFindDto, @Req() req: Request) {
    return this.chatToolService.list(query);
  }

  @Get('/list')
  @ApiOperation({ summary: '查询聊天工具列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async list(@Query() query: chatToolFindDto, @Req() req: Request) {
    query.status = 1;
    return this.chatToolService.list(query);
  }

  @Get('/categoryList')
  @ApiOperation({ summary: '查询分类列表' })
  async categoryList(@Req() req: Request) {
    return await this.chatToolService.categoryList();
  }

  @Get('/info')
  @ApiOperation({ summary: '查询聊天工具详情' })
  @ApiParam({ name: 'id', required: true })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async info(@Query() query: { id: number }, @Req() req: Request) {
    const entity = this.chatToolService.getEntity();
    return await entity.findOne({
      where: {
        id: query.id,
      },
    });
  }

  @Post('answers')
  @ApiOperation({ summary: 'AI搜索' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Header('Content-Type', 'application/octet-stream; charset=utf-8')
  // @Header('Content-Type', 'text/event-stream')
  // @Header('Cache-Control', 'no-cache')
  // @Header('Connection', 'keep-alive')
  async answers(@Body() body: chatToolAnswerDTO, @Req() req: Request, @Res() res: Response) {
    try {
      return this.chatToolService.Answers(body, req, res);
    } catch (error) {
      Logger.error(`[SearchController search]: ${error.message}`);
      res.end();
    }
  }
}
