import { get, post } from '@/utils/request'

export function initTeamAPI<T>(): Promise<T> {
  return post<T>({ url: '/team/init' })
}

export function getTeamInfoAPI<T>(): Promise<T> {
  return get<T>({ url: '/team/info' })
}

export function getTeamMembersAPI<T>(): Promise<T> {
  return get<T>({ url: '/team/members' })
}

export function searchUserExactAPI<T>(username: string): Promise<T> {
  return get<T>({ url: '/team/search-user', data: { username } })
}

export function addTeamMemberAPI<T>(username: string): Promise<T> {
  return post<T>({ url: '/team/add-member', data: { username } })
}

export function removeTeamMemberAPI<T>(userId: number): Promise<T> {
  return post<T>({ url: '/team/remove-member', data: { userId } })
}

export function updateCanvasTeamShareAPI<T>(data: { canvasId: string; active: boolean }): Promise<T> {
  return post<T>({ url: '/canvas/team/share', data })
}

export function getMyJoinedTeamsAPI<T>(): Promise<T> {
  return get<T>({ url: '/team/my-joined' })
}

export function updateTeamInfoAPI<T>(data: { teamId: number; name: string }): Promise<T> {
  return post<T>({ url: '/team/update', data })
}