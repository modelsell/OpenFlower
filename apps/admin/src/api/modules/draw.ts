import api from "..";
export default class DrawApi {
  static list() {
    return api.get("/galleryCategories/admin");
  }
  static add(params: Partial<Tp.LexiconCate>) {
    return api.post("/galleryCategories", params);
  }
  static update(cate: Partial<Tp.LexiconCate>) {
    return api.put(`/galleryCategories/${cate.id}`, cate);
  }
  static delete(id: number) {
    return api.delete(`/galleryCategories/${id}`);
  }
}
