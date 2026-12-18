import { get, post } from "@/utils/request"

/* gen inviteCode */
export function fetchGenInviteCodeAPI<T>() {
  return post<T>({
    url: "/user/genInviteCode",
  })
}

/* get inviteRecord */
export function fetchGetInviteRecordAPI<T>(data: {
  page?: number
  size?: number
}) {
  return get<T>({
    url: "/user/inviteRecord",
    data,
  })
}

/* get my invite codes (获取我的邀请码，自动生成5个) */
export function fetchGetMyInviteCodesAPI<T>() {
  return get<T>({
    url: "/activationCode/myInviteCodes",
  })
}

/* log invite link count */
export function fetchInviteCodeAPI<T>(data: { code: string }) {
  return get<T>({
    url: "/user/inviteLink",
    data,
  })
}
