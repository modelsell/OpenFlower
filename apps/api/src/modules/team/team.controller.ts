import { Controller, Get, Post, Body, Req, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/auth/jwtAuth.guard';
import { AdminAuthGuard } from '@/common/auth/adminAuth.guard';
import { Request } from 'express';
import { TeamService } from './team.service';

@ApiTags('team')
@Controller('team')
export class TeamController {
  constructor(private readonly service: TeamService) {}

  @Post('init')
  @ApiOperation({ summary: '初始化团队' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  init(@Req() req: Request) {
    return this.service.init(req);
  }

  @Get('info')
  @ApiOperation({ summary: '团队信息' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  info(@Req() req: Request) {
    return this.service.info(req);
  }

  @Get('members')
  @ApiOperation({ summary: '成员列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  members(@Req() req: Request) {
    return this.service.members(req);
  }

  @Get('admin/list')
  @ApiOperation({ summary: '管理员获取所有团队列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminList(@Query() params: any) {
    return this.service.adminList(params);
  }

  @Get('admin/members')
  @ApiOperation({ summary: '管理员获取团队成员列表' })
  @UseGuards(AdminAuthGuard)
  @ApiBearerAuth()
  adminMembers(@Query() params: any) {
    return this.service.adminMembers(params);
  }

  @Get('search-user')
  @ApiOperation({ summary: '精确用户名搜索用户' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  search(@Query('username') username: string) {
    return this.service.searchUser(String(username || ''));
  }

  @Post('add-member')
  @ApiOperation({ summary: '添加成员' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  add(@Req() req: Request, @Body() body: any) {
    return this.service.addMember(req, body);
  }

  @Post('remove-member')
  @ApiOperation({ summary: '移除成员' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(@Req() req: Request, @Body() body: any) {
    return this.service.removeMember(req, body);
  }

  @Get('my-joined')
  @ApiOperation({ summary: '我加入的团队列表' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  myJoined(@Req() req: Request) {
    return this.service.myJoined(req);
  }

  @Post('update')
  @ApiOperation({ summary: '更新团队信息（仅所有者）' })
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(@Req() req: Request, @Body() body: any) {
    return this.service.update(req, body);
  }
}
