declare namespace CanvasShowcase {
    interface info {
        id: number
        canvasId: string
        type: 'hero' | 'feed'
        sortOrder: number
        status: number
        createdAt: string
        updatedAt: string
        canvas?: {
            title: string
            snapshotUrl: string
            description: string
            workUrl: string
            shareActive: number
            shareId: string
        }
    }

    interface canvasItem {
        canvasId: string
        title: string
        snapshotUrl: string
        description: string
        workUrl: string
    }
}
