import api from "..";

export default class SettingApi {
  public static queryNotice(page: number = 1) {
    return api.get<WishRsp.BaseList<Tp.NoticeRsp>>("/noticeBoard", {
      params: {
        page,
      },
    });
  }

  static delNotice(id: number) {
    return api.delete(`/noticeBoard/${id}`);
  }

  static upNotice(id: number, data: Partial<Tp.NoticeRsp>) {
    return api.patch(`/noticeBoard/${id}`, data);
  }

  static addNotice(data: Partial<Tp.NoticeRsp>) {
    return api.post(`/noticeBoard`, data);
  }
}
