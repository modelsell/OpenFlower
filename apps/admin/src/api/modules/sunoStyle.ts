import api from "..";

export const sunoStyleApi = {
    list() {
        return api.get('/sunoStyle/list')
    },
    add(data: Partial<Api.SunoStyle.Info>) {
        return api.post('/sunoStyle/add', data)
    },
    update(data: Partial<Api.SunoStyle.Info>) {
        return api.post('/sunoStyle/update', data)
    },
    del(id: number) {
        return api.delete('/sunoStyle/delete', { params: { id } })
    }
}