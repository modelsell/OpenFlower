import { baseRequest } from '../'

export default class CanvasShowcaseApi {
    static async list(query: { page: number; pageSize: number; type?: string }) {
        return baseRequest<{
            count: number
            rows: CanvasShowcase.info[]
        }>({
            url: '/canvas-showcase/query',
            params: query,
        })
    }

    static add(data: { canvasId: string; type?: string; sortOrder?: number; status?: number }) {
        return baseRequest({
            method: 'post',
            url: '/canvas-showcase/add',
            data,
        })
    }

    static update(data: { id: number; canvasId?: string; type?: string; sortOrder?: number; status?: number }) {
        return baseRequest({
            method: 'put',
            url: '/canvas-showcase/update',
            data,
        })
    }

    static delete(data: { id: number }) {
        return baseRequest({
            method: 'delete',
            url: '/canvas-showcase/del',
            data,
        })
    }

    static searchCanvas(query: { q?: string; page?: number; pageSize?: number }) {
        return baseRequest<{
            count: number
            rows: CanvasShowcase.canvasItem[]
        }>({
            url: '/canvas-showcase/search-canvas',
            params: query,
        })
    }
}
