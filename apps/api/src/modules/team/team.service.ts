import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Request } from 'express';
import { TeamEntity } from './team.entity';
import { TeamMemberEntity } from './teamMember.entity';
import { UserEntity } from '../user/user.entity';

const teamUserFields = { id: true, username: true, avatar: true } as const;

@Injectable()
export class TeamService {
  constructor(
    @InjectRepository(TeamEntity)
    private readonly teamRepo: Repository<TeamEntity>,
    @InjectRepository(TeamMemberEntity)
    private readonly memberRepo: Repository<TeamMemberEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) { }

  /**
   * Get team member limit for a user based on their active package.
   * Uses raw SQL to avoid module coupling, following the pattern in userConcurrency.service.ts.
   */
  private async getTeamMemberLimitForUser(userId: number): Promise<number> {
    // Query user balance to get packageId and expirationTime
    const balanceRes = await this.teamRepo.manager.query(
      'SELECT packageId, expirationTime FROM user_balances WHERE userId = ? LIMIT 1',
      [userId],
    );
    const balance = balanceRes?.[0];
    if (!balance || !balance.packageId) return 1; // No package, default limit is 1

    // Check if package is still valid
    if (balance.expirationTime && new Date(balance.expirationTime).getTime() <= Date.now()) {
      return 1; // Package expired
    }

    // Query package to get teamMembersLimit
    const pkgRes = await this.teamRepo.manager.query(
      'SELECT teamMembersLimit FROM crami_package WHERE id = ? LIMIT 1',
      [balance.packageId],
    );
    const limit = Number(pkgRes?.[0]?.teamMembersLimit);
    return isNaN(limit) || limit < 1 ? 1 : limit;
  }

  async init(req: Request) {
    const ownerId = (req.user as any).id;
    let team = await this.teamRepo.findOne({ where: { ownerId } });
    if (!team) {
      const owner = await this.userRepo.findOne({ where: { id: ownerId } });
      const defaultName = `${String(owner?.username || '我的')}的团队`;
      team = await this.teamRepo.save({ ownerId, name: defaultName });
      await this.memberRepo.save({ teamId: team.id, userId: ownerId, role: 'owner' });
    } else if (!team.name || !String(team.name).trim()) {
      const owner = await this.userRepo.findOne({ where: { id: ownerId } });
      team.name = `${String(owner?.username || '我的')}的团队`;
      team = await this.teamRepo.save(team);
    }
    return { id: team.id, ownerId: team.ownerId, name: team.name };
  }

  async info(req: Request) {
    const ownerId = (req.user as any).id;
    const team = await this.teamRepo.findOne({ where: { ownerId } });
    if (!team) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    const owner = await this.userRepo.findOne({ where: { id: ownerId }, select: teamUserFields });

    // Get member limit using raw SQL helper
    const limit = await this.getTeamMemberLimitForUser(ownerId);

    // Count current members
    const memberCount = await this.memberRepo.count({ where: { teamId: team.id } });

    return {
      id: team.id,
      owner: { id: owner.id, username: owner.username, avatar: owner.avatar },
      name: team.name,
      memberLimit: limit,
      memberCount,
    };
  }

  async members(req: Request) {
    const ownerId = (req.user as any).id;
    const team = await this.teamRepo.findOne({ where: { ownerId } });
    if (!team) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    return this.memberList(team.id);
  }

  private async memberList(teamId: number) {
    const list = await this.memberRepo.find({ where: { teamId } });
    const userIds = list.map((t) => t.userId);
    const users = userIds.length ? await this.userRepo.find({ where: { id: In(userIds) }, select: teamUserFields }) : [];
    const rows = list.map((m) => {
      const u = users.find((x) => x.id === m.userId);
      return {
        id: m.id,
        userId: m.userId,
        role: m.role,
        createdAt: m.createdAt,
        user: { id: u?.id, username: u?.username, avatar: u?.avatar },
      };
    });
    return { rows };
  }

  async adminList(params: any) {
    const { page = 1, size = 10, order = 'desc', q } = params;
    const qb = this.teamRepo.createQueryBuilder('team');
    qb.leftJoinAndSelect('team.owner', 'owner');

    if (q) {
      qb.where('team.name LIKE :q OR owner.username LIKE :q', { q: `%${q}%` });
    }

    const [rows, count] = await qb
      .orderBy('team.createdAt', order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC')
      .take(size)
      .skip((page - 1) * size)
      .getManyAndCount();

    // Count members for each team
    const teamIds = rows.map((t) => t.id);
    const memberCounts =
      teamIds.length > 0
        ? await this.memberRepo
          .createQueryBuilder('member')
          .select('member.teamId', 'teamId')
          .addSelect('COUNT(member.id)', 'count')
          .where('member.teamId IN (:...ids)', { ids: teamIds })
          .groupBy('member.teamId')
          .getRawMany()
        : [];

    const countMap = {};
    memberCounts.forEach((c) => {
      countMap[c.teamId] = Number(c.count);
    });

    const formatted = rows.map((t) => ({
      id: t.id,
      name: t.name,
      ownerId: t.ownerId,
      ownerUsername: t.owner?.username,
      ownerAvatar: t.owner?.avatar,
      memberCount: countMap[t.id] || 0,
      createdAt: t.createdAt,
    }));

    return { rows: formatted, count, page };
  }

  async searchUser(username: string) {
    const key = String(username || '').trim();
    if (!key) return { user: null };
    const u = await this.userRepo.findOne({ where: [{ username: key }, { phone: key }] });
    if (!u) return { user: null };
    return { user: { id: u.id, username: u.username, avatar: u.avatar } };
  }

  async myJoined(req: Request) {
    const start = Date.now();
    const userId = (req.user as any).id;
    const memberStart = Date.now();
    const memberships = await this.memberRepo.find({ where: { userId } });
    const memberFindMs = Date.now() - memberStart;
    if (!memberships.length) {
      const totalMs = Date.now() - start;
      if (totalMs > 300) {
        Logger.warn(`team_my_joined_slow userId=${userId} memberFindMs=${memberFindMs} teamFindMs=0 ownerFindMs=0 totalMs=${totalMs}`, 'TeamService');
      }
      return { rows: [] };
    }
    const teamIds = memberships.map((m) => m.teamId);
    const teamStart = Date.now();
    const teams = await this.teamRepo.find({ where: { id: In(teamIds) } });
    const teamFindMs = Date.now() - teamStart;
    const ownerIds = teams.map((t) => t.ownerId);
    const ownerStart = Date.now();
    const owners = ownerIds.length ? await this.userRepo.find({ where: { id: In(ownerIds) } }) : [];
    const ownerFindMs = Date.now() - ownerStart;
    const rows = memberships.map((m) => {
      const t = teams.find((x) => x.id === m.teamId);
      const owner = owners.find((o) => o.id === (t?.ownerId || 0));
      return {
        teamId: m.teamId,
        role: m.role,
        joinedAt: m.createdAt,
        team: t ? { id: t.id, name: t.name, ownerId: t.ownerId } : null,
        owner: owner ? { id: owner.id, username: owner.username, avatar: owner.avatar } : null,
      };
    });
    const totalMs = Date.now() - start;
    if (totalMs > 300) {
      Logger.warn(
        `team_my_joined_slow userId=${userId} memberFindMs=${memberFindMs} teamFindMs=${teamFindMs} ownerFindMs=${ownerFindMs} totalMs=${totalMs}`,
        'TeamService',
      );
    }
    return { rows };
  }

  async findTeamByOwnerId(ownerId: number) {
    if (!ownerId) return null;
    const team = await this.teamRepo.findOne({ where: { ownerId } });
    return team || null;
  }

  async addMember(req: Request, body: any) {
    const ownerId = (req.user as any).id;
    const team = await this.teamRepo.findOne({ where: { ownerId } });
    if (!team) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    const key = String(body.username || '').trim();
    if (!key) throw new HttpException('username_required', HttpStatus.BAD_REQUEST);
    const user = await this.userRepo.findOne({ where: [{ username: key }, { phone: key }] });
    if (!user) throw new HttpException('user_not_found', HttpStatus.BAD_REQUEST);
    if (user.id === ownerId) throw new HttpException('cannot_add_self', HttpStatus.BAD_REQUEST);
    const exist = await this.memberRepo.findOne({ where: { teamId: team.id, userId: user.id } });
    if (exist) throw new HttpException('already_added', HttpStatus.BAD_REQUEST);

    // Check limit using raw SQL helper
    const limit = await this.getTeamMemberLimitForUser(ownerId);
    const currentCount = await this.memberRepo.count({ where: { teamId: team.id } });
    if (currentCount >= limit) {
      throw new HttpException('team_member_limit_reached', HttpStatus.FORBIDDEN);
    }

    await this.memberRepo.save({ teamId: team.id, userId: user.id, role: 'member' });
    return { ok: true };
  }

  async adminMembers(params: any) {
    const teamId = Number(params.teamId);
    if (!teamId) return { rows: [] };
    return this.memberList(teamId);
  }

  async removeMember(req: Request, body: any) {
    const ownerId = (req.user as any).id;
    const team = await this.teamRepo.findOne({ where: { ownerId } });
    if (!team) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    const userId = Number(body.userId);
    if (!userId) throw new HttpException('userId_required', HttpStatus.BAD_REQUEST);
    const member = await this.memberRepo.findOne({ where: { teamId: team.id, userId } });
    if (!member) throw new HttpException('member_not_found', HttpStatus.BAD_REQUEST);
    await this.memberRepo.delete({ id: member.id });
    return { ok: true };
  }

  async getOwnerByCanvas(canvas: { userId: number; teamId?: number }) {
    if (canvas.teamId) {
      const team = await this.teamRepo.findOne({ where: { id: canvas.teamId } });
      if (team) return team.ownerId;
    }
    return canvas.userId;
  }

  async isTeamMember(teamId: number, userId: number) {
    const m = await this.memberRepo.findOne({ where: { teamId, userId } });
    return !!m;
  }

  async update(req: Request, body: any) {
    const userId = (req.user as any).id;
    const teamId = Number(body.teamId);
    const name = String(body.name || '').trim();
    if (!teamId) throw new HttpException('teamId_required', HttpStatus.BAD_REQUEST);
    if (!name) throw new HttpException('name_required', HttpStatus.BAD_REQUEST);
    const team = await this.teamRepo.findOne({ where: { id: teamId } });
    if (!team) throw new HttpException('not_found', HttpStatus.NOT_FOUND);
    if (team.ownerId !== userId) throw new HttpException('forbidden', HttpStatus.FORBIDDEN);
    team.name = name;
    const saved = await this.teamRepo.save(team);
    return { ok: true, id: saved.id, name: saved.name };
  }
}
