import api from "..";

export class menuCateApi {
  static async list() {
    return api.get<{
      rows: Api.MenuCategory[];
      count: number;
    }>("/menu_cate/query");
  }
  // 新增分类
  static add(data: Partial<Api.MenuCategory>) {
    return api.post("/menu_cate/add", data);
  }
  static del(id: number) {
    return api.delete(`/menu_cate/del`, {
      data: { id },
    });
  }
  // 更新分类
  static update(data: Partial<Api.MenuCategory>) {
    return api.put(`/menu_cate/update`, data);
  }
}
