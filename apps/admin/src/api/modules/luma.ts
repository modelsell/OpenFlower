import api from "..";

export const lumaApi = {
    list(params: {
        page: number
        pageSize: number
    }) {
        return api.get<{
            count: number
            rows: Api.Luma.Info[]
        }>('/luma_video/listAdmin', { params });
    }
}