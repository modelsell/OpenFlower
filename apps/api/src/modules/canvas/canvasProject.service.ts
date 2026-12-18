import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { CanvasProjectEntity } from './canvasProject.entity';
import { CreateCanvasProjectDto, UpdateCanvasProjectDto } from './dto/canvasProject.dto';
import { CanvasEntity } from './canvas.entity';
import { TeamService } from '../team/team.service';

@Injectable()
export class CanvasProjectService {
  constructor(
    @InjectRepository(CanvasProjectEntity)
    private readonly projectRepo: Repository<CanvasProjectEntity>,
    @InjectRepository(CanvasEntity)
    private readonly canvasRepo: Repository<CanvasEntity>,
    private readonly teamService: TeamService,
  ) { }

  private async requireTeamMember(teamId: number, userId: number) {
    if (!(await this.teamService.isTeamMember(teamId, userId))) {
      throw new HttpException('无权访问此团队项目', HttpStatus.FORBIDDEN);
    }
  }

  async create(userId: number, dto: CreateCanvasProjectDto) {
    if (dto.teamId) await this.requireTeamMember(dto.teamId, userId);
    const p = this.projectRepo.create({
      ...dto,
      userId,
    });
    return await this.projectRepo.save(p);
  }

  async list(userId: number, teamId?: number) {
    const qb = this.projectRepo.createQueryBuilder('p');

    // 检查是否是团队owner
    let isOwner = false;
    if (teamId) {
      await this.requireTeamMember(teamId, userId);
      const team = await (this.teamService as any).teamRepo.findOne({ where: { id: teamId } });
      isOwner = team && team.ownerId === userId;
      // 团队模式: 显示该团队下 teamShareActive=1 的所有项目 + 自己创建的私有项目
      qb.where('p.teamId = :teamId', { teamId }).andWhere('(p.teamShareActive = 1 OR p.userId = :userId)', { userId });
    } else {
      // 非团队模式: 仅显示自己的项目
      qb.where('p.userId = :userId', { userId });
    }

    const projects = await qb.orderBy('p.updatedAt', 'DESC').getMany();

    // Count canvases per project (团队模式下统计团队内所有画布)
    const countsQb = this.canvasRepo
      .createQueryBuilder('c')
      .select('c.canvasProjectId', 'pid')
      .addSelect('COUNT(c.id)', 'count')
      .where('c.canvasProjectId IS NOT NULL');

    if (teamId) {
      // 团队模式: 统计该团队下所有画布（teamShareActive=1 或是自己的）
      countsQb.andWhere('c.teamId = :teamId', { teamId }).andWhere('(c.teamShareActive = 1 OR c.userId = :userId)', { userId });
    } else {
      countsQb.andWhere('c.userId = :userId', { userId });
    }

    const countResult = await countsQb.groupBy('c.canvasProjectId').getRawMany();

    const countMap = new Map();
    countResult.forEach((c) => countMap.set(c.pid, parseInt(c.count)));

    // 添加权限标识: canDelete (创建者或owner可删除)
    return projects.map((p) => ({
      ...p,
      canvasCount: countMap.get(p.id) || 0,
      canDelete: p.userId === userId || isOwner,
    }));
  }

  async update(userId: number, dto: UpdateCanvasProjectDto) {
    // 先查找项目（不限制userId，因为团队成员都可以重命名）
    const project = await this.projectRepo.findOneBy({ id: dto.id });
    if (!project) {
      throw new HttpException('Project not found', HttpStatus.NOT_FOUND);
    }

    // 检查权限：创建者、团队owner或团队成员都可以编辑
    const isCreator = project.userId === userId;
    let canEdit = isCreator;

    if (!canEdit && project.teamId && project.teamShareActive === 1 && dto.teamShareActive === undefined) {
      // 检查是否是团队成员
      const isMember = await this.teamService.isTeamMember(project.teamId, userId);
      canEdit = isMember;
    }

    if (!canEdit) {
      throw new HttpException('无权编辑此项目', HttpStatus.FORBIDDEN);
    }

    Object.assign(project, dto);
    return this.projectRepo.save(project);
  }

  async delete(userId: number, id: number, teamId?: number) {
    // 先查找项目（不限制userId）
    const project = await this.projectRepo.findOneBy({ id });
    if (!project) {
      throw new HttpException('Project not found', HttpStatus.NOT_FOUND);
    }

    const isCreator = project.userId === userId;
    let canDelete = isCreator;

    // 检查是否是团队owner
    if (!canDelete && project.teamId) {
      const team = await (this.teamService as any).teamRepo.findOne({ where: { id: project.teamId } });
      if (team && team.ownerId === userId) {
        canDelete = true;
      }
    }

    if (!canDelete) {
      throw new HttpException('无权删除此项目', HttpStatus.FORBIDDEN);
    }

    // Set canvases to unclassified (移除项目关联，但不删除画布)
    await this.canvasRepo.update({ canvasProjectId: id }, { canvasProjectId: null });

    return await this.projectRepo.softDelete({ id });
  }

  async moveCanvas(userId: number, canvasId: string, projectId: number | null) {
    // 先尝试找自己的画布
    let canvas = await this.canvasRepo.findOneBy({ canvasId, userId });

    // 如果不是自己的，检查是否是团队共享的画布
    if (!canvas) {
      const teamCanvas = await this.canvasRepo.findOne({
        where: { canvasId, teamShareActive: 1 },
      });
      if (teamCanvas?.teamId) {
        await this.requireTeamMember(teamCanvas.teamId, userId);
        // 团队共享的画布，允许团队成员移动
        canvas = teamCanvas;
      } else {
        throw new HttpException('Canvas not found', HttpStatus.NOT_FOUND);
      }
    }

    if (projectId) {
      // 先尝试找自己的项目
      let project = await this.projectRepo.findOneBy({ id: projectId, userId });

      // 如果不是自己的项目，检查是否是团队共享的项目
      if (!project) {
        const teamProject = await this.projectRepo.findOne({
          where: { id: projectId, teamShareActive: 1 },
        });
        // 只要目标项目是团队共享的，且画布和项目在同一团队，就允许放入
        if (teamProject && canvas.teamId && teamProject.teamId === canvas.teamId) {
          project = teamProject;
        }
      }

      if (project?.teamId) {
        await this.requireTeamMember(project.teamId, userId);
        if (project.teamId !== canvas.teamId) throw new HttpException('不能跨团队移动画布', HttpStatus.FORBIDDEN);
      } else if (project && canvas.teamId && canvas.userId !== userId) {
        throw new HttpException('不能移动他人的团队画布到个人项目', HttpStatus.FORBIDDEN);
      }
      if (!project) {
        throw new HttpException('Target project not found or not accessible', HttpStatus.NOT_FOUND);
      }
    }

    canvas.canvasProjectId = projectId;
    return await this.canvasRepo.save(canvas);
  }
}
