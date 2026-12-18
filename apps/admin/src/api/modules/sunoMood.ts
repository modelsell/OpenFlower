import api from "..";

export const sunoMoodApi = {
    list() {
        return api.get('/sunoMood/list')
    },
    add(data: Partial<Api.SunoMood.Info>) {
        return api.post('/sunoMood/add', data)
    },
    update(data: Partial<Api.SunoMood.Info>) {
        return api.post('/sunoMood/update', data)
    },
    del(id: number) {
        return api.delete('/sunoMood/delete', { params: { id } })
    }
}