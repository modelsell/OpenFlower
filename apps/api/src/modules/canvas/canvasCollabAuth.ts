import * as jwt from 'jsonwebtoken';

export type CanvasYjsAuthPayload = {
  exp?: number;
  id?: number | string;
  userId?: number | string;
  sub?: number | string;
};

export function extractCanvasAuthToken(data: { token?: unknown }) {
  return typeof data?.token === 'string' ? data.token.trim() : '';
}

export function verifyCanvasAuthToken(token: string, secret = process.env.JWT_SECRET): CanvasYjsAuthPayload | null {
  if (!token || !secret) return null;
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as CanvasYjsAuthPayload;
    return payload && Number.isSafeInteger(payload.exp) ? payload : null;
  } catch {
    return null;
  }
}

export function extractCanvasAuthUserId(payload: CanvasYjsAuthPayload | null) {
  const raw = payload?.id ?? payload?.userId ?? payload?.sub;
  const userId = Number(raw || 0);
  return Number.isFinite(userId) && userId > 0 ? userId : 0;
}

export async function canAccessCanvasRecord(userId: number, canvas: any, teamService?: { isTeamMember: (teamId: number, userId: number) => Promise<boolean> },
  personalShare?: (canvasId: string, userId: number) => Promise<boolean>) {
  if (!userId || !canvas) return false;
  if (Number(canvas.userId || 0) === Number(userId)) return true;
  const teamId = Number(canvas.teamId || 0);
  const teamShareActive = Number(canvas.teamShareActive || 0) === 1;
  if (!teamId) return personalShare ? personalShare(canvas.canvasId, userId) : false;
  if (!teamShareActive || !teamService?.isTeamMember) return false;
  try {
    return !!(await teamService.isTeamMember(teamId, userId));
  } catch {
    return false;
  }
}
