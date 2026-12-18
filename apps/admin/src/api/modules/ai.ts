import api from "..";

export default class aiApi {
  // static
}

export class aiCateApi {
  static async list() {
    return api.get("/modelCategories/admin");
  }
  // 新增分类
  static add(data: Partial<Tp.LexiconCate>) {
    return api.post("/modelCategories", data);
  }
  static del(id: number) {
    return api.delete(`/modelCategories/${id}`);
  }
  // 更新分类
  static update(data: Partial<Tp.LexiconCate>) {
    return api.put(`/modelCategories/${data.id}`, data);
  }
}
