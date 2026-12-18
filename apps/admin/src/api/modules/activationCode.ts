import request from '@/api'

export default {
    list: (params: any) => request.get('/activationCode/list', { params }),
    create: (data: any) => request.post('/activationCode/create', data),
    batchGenerate: (data: any) => request.post('/activationCode/batchGenerate', data),
    reviewTask: (id: number, approve: boolean) => request.post('/activationCode/reviewTask', { id, approve }),
    update: (data: any) => request.post('/activationCode/update', data),
    delete: (id: number) => request.delete('/activationCode/delete', { params: { id } }),
}
