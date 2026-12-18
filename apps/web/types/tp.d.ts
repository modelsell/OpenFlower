declare namespace WishRsp {
  interface BaseList<T> {
    rows: T[]
    count: number
    page: number
  }

  // 抠图的详情
  interface Matting {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    type: string
    originalImageUrl: string
    userId: number
    modifyImageUrl: null
    taskId: string
    // 1成功 其他0以上是正在处理中 0以下是失败
    status: 0 | 1 | 2 | 3 | 4 | -1 | -2 | -3 | -4 | -5 | -7 | -8
    responseJson: null
  }
}

declare namespace ImgActions {
  type actionsTypes =
    | "segmentation"
    | "enhance"
    | "scale"
    | "imgstyle"
    | "imgStyle"
    | "poster"
    | "colorize"
    | "inpaint"
    | "r-background"
    | "idphoto"
    | "colorization"
    | "imgposter"
}

declare namespace Tp {
  type LoginModeType = "registry" | "getBack" | "login"
  // fast 快速 relax 普通 flux 没有速度选择
  type speedType = "fast" | "relax"
  interface DrawImgInfo {
    imageUrls?: { url: string }[]
    id: number
    createdAt: string
    updatedAt: string
    deletedAt?: any
    userId: number
    jobId: number
    extraParam: string
    prompt?: any
    imgUrl: string
    fullPrompt: string
    randomDrawId: string
    progress?: any
    durationSpent?: any
    status: number
    action: string
    orderId?: any
    rec: number
    message_id?: any
    custom_id?: any
    fileInfo?: string | DrawImgFileInfo
    extend?: any
    isDelete: number
    isSaveImg: boolean
    messageInfo?: string | DrawImgMessageInfo
    channelType: string
    seed_id?: any
    chinese_prompt?: any
    isGroup: boolean
    failedReason?: string
    model?: string
  }
  interface ReplicateInfo {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: string
    image_url: string
    failed_reason: string
    userId: number
    //ecommerce 虚拟试衣 realisticoutpainter 图像扩展 realistic 背景替换
    type: "ecommerce" | "realisticoutpainter" | "realistic"
    //'starting开始 succeeded 成功 failed 失败
    status: "starting" | "succeeded" | "failed"
    jobId: string
  }
  interface DrawImgMessageInfo {
    id: string
    action: string
    customId: string
    botType: string
    prompt: string
    promptEn: string
    description: string
    state: string
    mode: string
    proxy: string
    submitTime: number
    startTime: number
    finishTime: number
    imageUrl: string
    status: string
    progress: string
    failReason: string
    buttons: Button[]
    maskBase64: string
    properties: Properties
  }
  interface DrawImgFileInfo {
    width: number
    height: number
    size: number
    filename: string
    cosUrl: string
    cosType: string
  }

  interface Properties {
    botType: string
    notifyHook: string
    flags: number
    messageId: string
    messageHash: string
    nonce: string
    finalPrompt: string
    progressMessageId: string
    messageContent: string
  }

  interface Button {
    customId: string
    emoji: string
    label: string
    type: number
    style: number
  }

  interface FileInfo {
    width: number
    height: number
    size: number
    filename: string
    cosUrl?: string
    cosType: string
  }

  // 获取种子
  interface GetSeed {
    id: string
    action: string
    prompt: string
    promptEn: string
    description: string
    state: string
    submitTime: number
    startTime: number
    finishTime: number
    imageUrl: string
    status: string
    progress: string
    failReason: string
    properties: Properties
    buttons: Button[]
  }

  interface Button {
    customId: string
    emoji: string
    label: string
    style: number
    type: number
  }

  interface Properties {
    finalPrompt: string
    finalZhPrompt: string
  }

  // 全局配置配置
  interface mjDrawConfig {
    lumaPlatform: "lumaGo" | "lumaOther"
    siteName: string
    siteTitleName: string
    vxNumber: string
    robotAvatar: string
    baiduCode: string
    buyCramiAddress: string
    registerSendStatus: string
    registerSendModel3Count: string
    registerSendModel4Count: string
    registerSendDrawMjCount: string
    firstRegisterSendStatus: string
    firstRegisterSendRank: string
    firstRregisterSendModel3Count: string
    firstRregisterSendModel4Count: string
    firstRregisterSendDrawMjCount: string
    inviteSendStatus: string
    inviteGiveSendModel3Count: string
    inviteGiveSendModel4Count: string
    inviteGiveSendDrawMjCount: string
    invitedGuestSendModel3Count: string
    invitedGuestSendModel4Count: string
    invitedGuestSendDrawMjCount: string
    isVerifyEmail: string
    signInStatus: string
    signInModel3Count: string
    signInModel4Count: string
    signInMjDrawToken: string
    emailRegisterStatus: string
    emailLoginStatus: string
    mjProxyImgUrl: string
    mjUseBaiduFy: string
    mjHideNotBlock: string
    mjHideWorkIn: string
    mjChannel: string
    mjNoticeInfo: string
    fastMjLimitCount: string
    relaxMjLimitCount: string
    fastMjPriceFree: string
    fastDrawingMjPrice: string
    fastMixedGraphMjPrice: string
    fastZoomInMjPrice: string
    fastReMjPrice: string
    fastArrowMjPrice: string
    fastFaceChangeMjPrice: string
    fastVariantsMjPrice: string
    fastZoomMjPrice: string
    fastLocalRedrawMjPrice: string
    fastSpellParsingMjPrice: string
    relaxMjPriceFree: string
    relaxDrawingMjPrice: string
    relaxMixedGraphMjPrice: string
    relaxZoomInMjPrice: string
    relaxReMjPrice: string
    relaxArrowMjPrice: string
    relaxFaceChangeMjPrice: string
    relaxVariantsMjPrice: string
    relaxZoomMjPrice: string
    relaxLocalRedrawMjPrice: string
    relaxSpellParsingMjPrice: string
    sunoNoticeInfo: string
    sunoPrice: string
    filingNumber: string
    companyName: string
    siteRobotName: string
    isShowAppCatIcon: string
    clientFavoIconPath: string
    clientLogoPath: string
    clientHomePath: string
    isAutoOpenNotice: string
    phoneRegisterStatus: string
    phoneLoginStatus: string
    clientIntegralIcon: string
    clientIntegralName: string
    salesBaseRatio: string
    salesSeniorRatio: string
    salesAllowDrawMoney: string
    appMenuHeaderTips: string
    appMenuHeaderBgUrl: string
    packageNoticeInfo: string
    appNoticeInfo: string
    galleryNoticeInfo: string
    rocketAiKey: string
    payWechatStatus: string
    payHupiStatus: string
    payEpayStatus: string
    payEpayApiPayUrl: string
    payEpayChannel: string
    mindDefaultData: string
    privacyAgreement_en?: string
    userAgreement_en?: string
    privacyAgreement: string
    userAgreement: string
    pptNoticeInfo: string
    pptPrice: string
    darkClientLogoPath: string
    primaryColor: string
    primarySecondColor: string
    primaryDarkColor: string
    primaryHoverColor: string
    primaryPressedColor: string
    primarySupplColor: string
    globalBoxRadius: string
    globalCustomCss: string
    discoverBg: string
    segmentationPrice: string
    enhancePrice: string
    colorizePrice: string
    colorizeNotice: string
    imgStylePrice: string
    imgStyleNotice: string
    scalePrice: string
    inpaintPrice: string
    idphotoPrice: string
    colorizationPrice: string
    aiFaceNoticeInfo: string
    blendNoticeInfo: string
    dellDrawNoticeInfo: string
    segmentationNotice: string
    enhanceNotice: string
    scaleNotice: string
    searchNotice: string
    searchVals: string
    lumaPrice: string
    lumaNotice: string
    lumaStatus: "0" | "1"
    lumaBigModelStatus: "0" | "1"
    lumaBigModelPrice: string
    lumaRunwayModelStatus: "0" | "1"
    lumaRunwayModelPrice5: string
    lumaRunwayModelPrice10: string
    imgFluxStatus: "0" | "1"
    kelingStatus: "0" | "1"
    // kelingPrice5: string
    // kelingPrice10: string
    kelingStdPrice5: string
    kelingStdPrice10: string
    kelingProPrice5: string
    kelingProPrice10: string
    lumaPikaModelStatus: "0" | "1"
    lumaPikaModelPrice: string
    imgFluxUrl: string
    imgFluxToken: string
    imgGptImage2Price?: string | number
    imgFluxPrice: string
    imgNanoBanana21Price?: string | number
    imgSeedream50FlashPrice?: string | number
    imgSeedream50ProPrice?: string | number
    imgSeedream55Price?: string | number
    packageStatus: "0" | "1"
    downStatus: "0" | "1"
    customButton1: string
    customButton2: string
    customButton3: string
    customButton1Url:string
    customButton2Url:string
    customButton3Url:string
    customButton1Icon:string
    customButton2Icon:string
    customButton3Icon:string
    aiToolsStatus: "0" | "1"
    inviteImgUrl:string
    homepageTitleInfo: string
    homepageTitleInfoDesc: string
    inviteImgDetailUrl: string
    inviteDetailDocUrl: string
    invite2ImgDetailUrl: string
    invite2DetailDocUrl: string
    vxNumberImg:string
    midjourneyVideoUrl: string
    midjourneyTutorialUrl: string
    downUrl: string
    contactStatus: "0" | "1"
    contactUrl: string
    replicate_timeout: string
    replicate_url: string
    replicate_notice: string
    replicate_token: string
    replicate_ecommerce_state: string
    replicate_ecommerce_price: string
    replicate_realisticoutpainter_state: string
    replicate_realisticoutpainter_price: string
    replicate_realistic_state: string
    replicate_realistic_price: string

    //绘画浏览方式
    chatHistoryMood: string

    mjDrawName: string
    model3Name: string
    model4Name: string
    mj_integral_type: string
    suno_integral_type: string
    ppt_integral_type: string
    all_video_integral_type: string
    replicate_integral_type: string
    pic_integral_type: string
    chatThesisNotice: string
    // 小说公告
    novelNotice:string
    // 小说推荐模型文字
    novelRecommend:string
    // 建模
    tripo3dStatus:"0" | "1"
    tripo3dPrice: string
    tripo3dUrl:string
    tripo3d_integral_type:string;
    tripo3d_notice: string
    // 海报
    imgposterNotice: string
    imgposterPrice: string
    imgMultiAnglePrice: string
    mjBatchMaxTasks: number
    mjBatchRelaxCost: number
    mjBatchFastCost: number
    // 阿里oss加速域名
    aliOssAcceleratedDomain: string

    //Logo样式
    LogoSiderBarStatus:"0" | "1"
    //左侧菜单展示
    SiderBarStatus:"0" | "1"

  }

  // 创建音乐接口参数
  interface CreateMusicParams {
    title: string
    category: string
    prompt: string
    instrumental: boolean
    mv?: string // 新增mv参数，支持chirp-bluejay等值
  }
  interface MusicGalleryParams {
    page?: number
    size?: number
    styleId?: number
  }

  // 音乐列表
  interface MusicInfoListRsp {
    rows: MusicInfo[]
    count: number
    countQueue: number
    page: number
  }

  interface MusicInfo {
    isSel?: boolean
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    sunoId: string
    musicUrl: string
    jobId: number
    imageUrl: string
    majorModelVersion: string
    modelName: string
    categoryName: string
    songMood: string
    chnCatName: string
    lyrics: string
    rec: number
    title: string
    prompt: string
    type: number
    status: number
    userId: number
    instrumental: boolean
    // 是否续写
    isContinue: boolean
  }

  interface MenuItem {
    badge?: string | number
    badgeColor?: string
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    menuName: string
    menuPath: string
    menuIcon: string
    menuImg: string
    menuDesc: string
    menuTipText: string
    menuType: number
    menuPlatform: number
    isToolbox: boolean
    isToolTop: boolean
    menuIframeUrl: string
    order: number
    isShow: boolean
    isJump: boolean
    isNeedAuth: boolean
	name: string
	menus: MenuItem[]
  }

  // 词库分类
  interface Lexicon {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    enKeyword: string
    cnKeyword: string
    category: string
    image: string
    sort: number
    status: number
  }

  interface LexiconCate {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    name: string
    sort: number
    status: number
  }

  // 商业案例
  interface showCaseCate {
    code: string
    name: string
  }

  interface showCase {
    category_code: string
    description_cn: string
    description_en: string
    image_url: string | null
    updated_at: string
  }

  // Pending messages and persisted messages share one shape.
  type Chat = ChatMessage
  type RequestOptions = ChatMessage['requestOptions']

  interface PptParams {
    title: string
    count: number | string
    user_name?: string
    color?: string
    style?: "科技" | "商务" | "小清新" | "极简" | "中国风" | "可爱卡通"
  }
  interface PptTaskParams {
    text: string
    cover_id?: string
    complex?: 1 | 2 | 3
    custom_data: Customdata
  }

  interface Customdata {
    title: string
    sub_title: string
    author: string
    catalogs?: Catalog[]
    contents?: Content2[]
  }

  interface Content2 {
    catalog_index: number
    sub_catalog_index?: number
    content: (Content | string)[]
    picture?: string[]
  }

  interface Content {
    key: string
    value: string
  }

  interface Catalog {
    catalog: string
    sub_catalog?: SubCatalog[] | string[]
  }
  interface CatalogRef {
    catalog: string
    sub_catalog?: SubCatalog[]
  }
  interface SubCatalog {
    text: string
  }

  interface ThemeStyleInfo {
    cover_image: string
    cover_id: string
    color: string
    color_list: string[]
  }
  interface pptListInfo {
    id: number
    createdAt: string
    deletedAt: string
    pptId: string
    pptInfo: string | Tp.PptRspInfo
    updateAt: string
    userId: number
    //  1正在生成中 2成功 3失败
    status: 1 | 2 | 3
  }
  interface PptRspInfo {
    id: string
    input_text: string
    pptx_url: string | undefined
    images_url: Imagesurl[] | undefined
    ppt_title: string
    page_count: number
    download_count: number
    introduce: string
    progress: number
    status: number
    first_image_up_at: string
    created_at: string
    updated_at: string
    other: null
    pdf_url: null
    state_description: string
    process_url: string
    preview_url: string
  }

  interface Imagesurl {
    url: string
    time: number
  }
  interface ModelActiveInfoType {
    modelName: string
    model: string
    deduct: number
    deductType: number
    maxRounds: number
    isMultimodal: boolean
    category_id: string
    icon: string
    maxModelTokens: number
    maxResponseTokens: number
    isArbitraryMultimodal: boolean
    supportsTools?: boolean
    supportsReasoning?: boolean
    reasoningType?: 'reasoning_effort' | 'thinking' | 'thinking_config' | 'none'
    reasoningEfforts?: string[]
    thinkingBudgets?: number[]
    reasoningLabel?: string
    billingSource?: 'platform_or_custom_api' | 'user_custom_api'
    requiresCustomCredential?: boolean
  }

  interface ModelLabelInfo {
    name?: string
    icon?: string
    disabled?: boolean
    label?: string
    value?: string
    parentInfo?: ParentInfo
    childInfo?: ChildInfo
    cateInfo?: {
      name: string
      icon: string
      disabled: boolean
    }
  }

  interface ChildInfo extends ModelActiveInfoType {
    modelName: string
    model: string
    deduct: number
    deductType: string
    maxRounds: number
    isMultimodal: boolean
    category_id: string
    icon: string
    maxModelTokens: number
    maxResponseTokens: number
    deductToken: number
    parentInfo: ParentInfo
  }

  interface ParentInfo {
    label: string
    val: string
  }

  interface InternetModelInfo {
    id: string
    title: string
    link: string
    description: string
    favicon: string
  }
  interface ChatAppModelInfo {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    userId: number
    appId: number
    catId: number
    appType: string
    public: boolean
    status: number
    order: number
    appName: string
    appRole: string
    appDes: string
    coverImg: string
    demoData: string
    preset: string
    loading?: boolean
  }
  interface ModelInfoApp {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt?: any
    name: string
    catId: number
    des: string
    coverImg: string
    order: number
    status: number
    demoData: string
    role: string
    public: boolean
    userId?: any
    catName: string
    loading: boolean
    catImg?: string
    isGpts: boolean
    gptsId: string
    title?: string
    cover?: string
    category?: any
    tips?: string
  }

  interface oneQueryModelInfo {
    demoData: any[]
    coverImg: string
    des: string
    name: string
    isGpts: boolean
    gptsId: string
  }

  // 模型列表接口数据
  interface ModelListRspType {
    modelTypeList: ModelTypeList[]
    modelMaps: ModelMaps
    modelCategory: ModelCategory[]
  }

  interface ModelCategory {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    name: string
    sort: number
    status: number
    icon: string
  }

  interface ModelMaps {
    [key: string]: Tp.ModelActiveInfoType[]
  }

  interface ModelTypeList {
    label: string
    val: string
  }

  interface NoticeRsp {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    title: string
    tags: string
    content: string
    order: number
  }

  interface ToolInfo {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    name: string
    sort: number
    status: number
    type: string
    chatTools: ChatTool[]
  }

  interface ChatTool {
    id: number
    createdAt: string
    updatedAt: string
    deletedAt: null
    categoryId: number
    comment: string
    form: Form[]
    cover: string
    title: string
    sort: number
    tips: string
    status: number
    replyCount: number
    wordAttribute: number
    randomAttribute: number
    topicAttribute: number
  }

  interface Form {
    id: string
    name: string
    props: Props
    title: string
  }

  interface Props {
    rows?: number
    field: string
    title: string
    autosize?: boolean
    maxlength?: number
    isRequired: boolean
    placeholder?: string
    defaultValue: string
    options?: string[]
  }
}
