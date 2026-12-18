import { Body, Controller, Delete, Get, Post, Query, UseGuards, Req } from '@nestjs/common';
import { ActivationCodeService } from './activationCode.service';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('activationCode')
@Controller('activationCode')
export class ActivationCodeController {
  constructor(private readonly activationCodeService: ActivationCodeService) {}

  @Get('list')
  @ApiOperation({ summary: 'Admin: 获取激活码列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async findAll(@Query() query: any) {
    return this.activationCodeService.findAll(query);
  }

  @Post('create')
  @ApiOperation({ summary: 'Admin: 创建激活码' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async create(@Body() body: any) {
    return this.activationCodeService.create(body);
  }

  @Post('batchGenerate')
  @ApiOperation({ summary: 'Admin: 批量生成激活码' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async batchGenerate(@Body() body: any) {
    return this.activationCodeService.batchGenerate(body);
  }

  @Post('update')
  @ApiOperation({ summary: 'Admin: 更新激活码' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async update(@Body() body: any) {
    const { id, ...res } = body;
    return this.activationCodeService.update(id, res);
  }

  @Delete('delete')
  @ApiOperation({ summary: 'Admin: 删除激活码' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  async delete(@Query('id') id: number) {
    return this.activationCodeService.delete(id);
  }

  @Post('genTaskCode')
  @ApiOperation({ summary: 'User: 完成任务生成单次码' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async genTaskCode(@Req() req, @Body() body: { link: string }) {
    return this.activationCodeService.genTaskCode(req.user.id, body?.link);
  }

  @Post('reviewTask')
  @UseGuards(AdminAuthGuard)
  reviewTask(@Req() req, @Body() body: { id: number; approve: boolean }) {
    return this.activationCodeService.reviewTask(body?.id, body?.approve, req.user.id);
  }

  @Get('myInviteCodes')
  @ApiOperation({ summary: 'User: 获取我的邀请码列表（自动生成5个）' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getMyInviteCodes(@Req() req: any) {
    const userId = req.user.id;
    return this.activationCodeService.getUserInviteCodes(userId);
  }
}
