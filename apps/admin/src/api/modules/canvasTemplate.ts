import api from "../index"

export default {
  queryTemplates: (data: any) => api.post("canvas-template/admin/list", data),
  setTemplate: (data: any) => api.post("canvas-template/admin/set", data),
  delTemplate: (data: { id: number }) => api.post("canvas-template/admin/del", data),
  toggleStatus: (data: { id: number; status: number }) =>
    api.post("canvas-template/admin/toggle-status", data),
  captureFromCanvas: (data: { sourceCanvasId: string }) =>
    api.post("canvas-template/admin/capture", data),
  exportTemplates: () => api.post("canvas-template/admin/export"),
  importTemplates: (data: { list: any[]; overwrite?: boolean }) =>
    api.post("canvas-template/admin/import", data),
}
