# OpenFlower 主页规划

## 品牌与定位

OpenFlower 是源码可用的 AI 创作工作空间。首页主张是「让灵感，自由生长」，从单项创作能力介绍到项目与画布协作，再介绍账户与平台能力。

视觉沿用深色与金色品牌；以琥珀、玻璃和金属拼接的花朵表达 OpenFlower 的灵感绽放理念。界面中的作品、波形和节点连线均标注为概念示意，不是用户作品或实时生成结果。

## 内容与入口

| 顺序 | 内容 | 目的与入口 |
| --- | --- | --- |
| 首屏 | 品牌主张与创作主视觉 | 主按钮进入 `/image`，次按钮查看工具介绍 |
| 创作工具 | 对话、图像、视频、音乐、音频、3D 六个工作室 | 可切换介绍，分别进入 `/chat`、`/image`、`/video`、`/music`、`/audio`、`/modeling` |
| 无限画布 | 素材组织、节点连接、保存、复用与协作 | 进入 `/projects` 后打开画布 |
| 使用场景 | 品牌视觉、视频内容、音乐声音 | 展示组合使用方式，连接对应工作室 |
| 创作配套 | 项目、探索模板、账户订阅、邀请奖励 | `/projects`、`/explore`、`/pay`、`/share` |
| 源码与许可 | 非商业、内部自用、对外提供须公开源码 | 介绍项目定位，不承诺托管服务或企业 SLA |
| 常见问题 | 工具与画布关系、模型费用、自部署 | 解释入口与使用方式 |
| 结束引导 | 下一块拼图，由你创造 | 返回创作入口 |

内容依据 `README.md`、`docs/architecture/api-domains.md` 与实际路由、页面和 API 实现。音色克隆/设计尚有提交阻断，不作为已可用功能宣传；也不宣传自动成片、无限额度、自动续费或商用版权保证。模型、价格与奖励依赖站点配置。

## 共享实现

- `packages/ui/home/content.mjs`：中英文文案与工作室路由。
- `packages/ui/home/index.mjs`：共享页面渲染、图标、标签切换、键盘导航、邀请参数与事件清理。
- `packages/ui/home/styles.css`：隔离在 `.om-home` 下的样式、响应式布局与减少动画偏好。
- `apps/web/src/views/liblib/CanvasHome.vue`：应用 `/home`，使用 Vue Router 与语言存储；顶部由共享布局展示后台配置的顶部菜单及账户控件。

导航显隐遵循[授权登录规则](authorized-navigation.md)：普通入口展示后台配置的顶部菜单，配置授权登录成功后隐藏，工作区页面同步切换。
- `apps/landing/build.mjs`：预渲染完整中文 HTML 并复制本地资源；静态版保留无 JavaScript 时的文案、链接和 FAQ。

静态页开发命令 `pnpm dev:landing` 会先构建再预览；修改源文件后需重新运行。部署静态版时发布 `apps/landing/dist`。同域的工作室路径仍需由 Web 应用承接。

## 本地验证（2026-09-05）

- Node 20.20.2 下 Web 生产构建通过，静态页构建通过。
- 仓库测试 25 项、导航与路由测试 20 项通过，仓库结构检查与 diff 空白检查通过。
- Chromium 检查两套首页在 320、390、768、1024、1440px 下均无横向溢出，画布节点完整显示，字体保持一致。
- 静态页验证六个标签切换、方向键与 Home 键导航、FAQ、手机菜单、中英文切换与保存、22 个入口的邀请参数、禁用 JavaScript 后的静态内容。没有页面脚本异常或资源请求失败。
- 应用内首页使用本地模拟的公开配置与空列表验证布局、语言切换、工作室路由及登录拦截；点击受保护的图像入口会显示现有登录弹窗并保存 `/image` 目标。未验证真实模型生成、支付或生产服务。
- 全量 `vue-tsc` 被项目其他文件的类型错误阻断；本次首页文件未报告类型错误。生产构建仍有原项目的大分包和旧图片引用警告。
- 本次只修改本地代码，未执行线上部署。

## 主视觉来源

- 工具：内置 `image_gen`，通过 imagegen skill 使用。
- 资源：`packages/ui/home/assets/flower-bloom.jpg`，409 KB，本地资源，无第三方图片或字体依赖。
- 生成后仅做 JPEG 格式压缩；原生成文件保留在工具输出目录。
- 最终提示词：

> Use-case: stylized-concept. Create a premium editorial art image for the OpenFlower AI creative workspace website, not a website screenshot. Landscape 3:2. A magnificent sculptural flower, petals made of folded translucent amber glass and brushed champagne gold metal, subtly tessellated into polygonal mosaic facets, opening like an organic starburst. At the center an intricate dark bronze seed head. A few small red-orange glass fragments suspended near its outer petals. Almost black warm charcoal studio background, sharply directional warm lighting, tactile reflections, analog fine grain, sophisticated gallery photography, ultra detailed physically plausible 3D rendering. Single sculptural bloom fills the center 80 percent of the frame, asymmetrical and visually striking. Luxury creative software campaign art. No text, no letters, no watermark, no logo, no border, no user interface, no purple gradients.
