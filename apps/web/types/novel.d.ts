declare namespace Novel{
    interface Info{
        name: string
        introduce: string
        cover: string
    }
    interface Chapter{
        name: string
        content: string
        novelId: number
        id: number,
        createdAt: string,
        updatedAt: string,
        deletedAt: null,
        userId: number,
        wordCount: number
    }
    interface Role{
       novelId: number,
        name: string,
        sex: number,
        character: string,
        introduction: string
    }
    interface Content{
        storyBackground: string,
        roles: number[],
        relationship: string,
        plot: string,
        writingStyles: number[] | string,
        writingRequirements: number[] | string,
        model: string,
        prevChapterId?: number,
        chapterId: number,
        novelId: number
    }
    interface Prompt{
        title: string,
        prompt:string,
        desc: string,

    }
    interface Continue{
        novelId: number,
        chapterId: number,
        prevChapterId: number,
        model: string,
        continue_requirement: string,
        roles: number[]
    }
}