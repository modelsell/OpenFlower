declare namespace Api {
  interface ListQuery {
    page?: number
    size?: number
    [filter: string]: string | number | boolean | null | undefined | string[]
  }
  interface NamedOption {
    id: number
    name: string
  }
  interface UserOption {
    id: number
    username: string
  }
  interface MenuCategory extends NamedOption {
    sort: number | null
  }
  interface CatalogItem extends NamedOption {
    order: number
  }
  interface SalesUserSettings {
    userId: number
    performanceRatio: number
    salesOutletName: string
  }
  interface RowsData<T = any> {
    total: number
    list: T[]
  }
  interface RowsParams {
    page?: number
    pageSize?: number
  }

  namespace SunoStyle {
    interface Info {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      name: string
      image: string
      word: string
    }
  }

  namespace SunoMood {
    interface Info {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      name: string
      image: string
      word: string
    }
  }
  namespace Luma {
    interface Info {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      image_url: string
      user_prompt: string
      aspect_ratio: string
      video_url: string
      status: string
      video_info: Videoinfo
      failed_reason: null | string
      jobId: string
      userId: number
      luma_video_id: string
      server_id: null | string
      user: User
    }

    interface User {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      username: string
      password: string
      status: number
      sex: number
      email: string
      phone: null
      avatar: string
      sign: string
      registerIp: string
      lastLoginIp: string
      inviteCode: string
      invitedBy: string
      role: string
      openId: string
      client: null
      inviteLinkCount: number
      consecutiveDays: number
      violationCount: number
    }

    interface Videoinfo {
      id: string
      liked: null
      state: string
      video: Video
      prompt: string
      created_at: string
      estimate_wait_seconds: null
    }

    interface Video {
      url: string
      width: number
      height: number
      thumbnail: null
      download_url?: string
    }
  }
  namespace Novel {
    interface Info {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      name: string
      introduce: string
      cover: string
      userId: number
      isTop: number
      user: {
        username: string
      }
    }
    interface RoleInfo {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      userId: number
      novelId: number
      name: string
      sex: 0 | 1 | 2 | 3 // 0: 男, 1: 女 2 未知 3 无性别
      character: string
      introduction: string
    }

    interface Chapter {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      name: string
      content: string
      novelId: number
      userId: number
      wordCount: number
    }
    interface PromptInfo {
      id: number
      createdAt: string
      updatedAt: string
      deletedAt: null
      title: string
      prompt: string
      userId: number
      useCount: number
      type: // 写作风格
      | "write_style"
        // 写作要求
        | "write_require"
      status:
        | 0 // 仅自己可见
        | 1 // 提交审核
        | 2 // 审核通过
    }
  }
}
