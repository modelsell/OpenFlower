import { NotFoundException } from '@nestjs/common';
import { CanvasEntity } from '@/modules/canvas/canvas.entity';
import { CanvasService } from '@/modules/canvas/canvas.service';
import { TeamService } from './team.service';
import { Repository } from 'typeorm';

export async function resolveMediaPayer(userId: number, canvasId: string, canvases: Repository<CanvasEntity>,
  teams: TeamService, access: CanvasService) {
  if (!canvasId) return { payer: userId, canvasName: '' };
  const canvas = await canvases.findOne({ where: { canvasId } });
  if (!canvas || !access) throw new NotFoundException('画布不可用');
  await access.requireCanvasMember(userId, canvasId);
  const sharedTeam = canvas.teamId && Number(canvas.teamShareActive) === 1 && await teams.isTeamMember(canvas.teamId, userId);
  const payer = sharedTeam ? await teams.getOwnerByCanvas(canvas) : userId;
  if (!payer) throw new NotFoundException('画布付款账户不可用');
  return { payer, canvasName: canvas.title || '' };
}
