# OpenFlower 首页与版本介绍

## 用户入口

| 入口 | 内容 | 开始创作 |
| --- | --- | --- |
| `/home` | 选择普通版或 Pro 版，展开对比查看适合的作品、创作步骤、修改和协作方式 | 每张卡片提供独立的介绍链接与工作台按钮 |
| `/home/standard` | 普通版的对话、图像、视频、音乐、音频、3D 工作室及无限画布，配有工具演示、使用场景和可直达的源码介绍区 `#om-source` | 默认站内 `/image`，也能从工具标签进入具体工作室或从 `/projects` 进入画布 |
| `/home/pro` | 四组工作台导览、可切换的《潮汐之花》分镜、剪辑录屏和按任务分类的功能清单 | 新窗口打开 [OpenFlower Pro](https://app.openflower.cc/) 或工具对应的站内路径，定价链接到该站的 `/pricing` |

三个页面均可匿名访问。普通版工作台沿用原有登录拦截和登录后回跳。只有站内链接使用 `data-app-link` 传递邀请码。Pro 与 GitHub 使用独立的外链且不传递来源网址。普通版的 OF-NC-SA-1.0 许可仅在其适用的页面展示。

普通版内容依据本项目的工作室路由、项目和画布。Pro 内容依据独立项目 OpenFlower-pro 的 `README.md`、`docs/film-director.md`、`docs/director-canvas.md` 与实机界面。实际可用功能、模型、用量和定价以各站配置为准。

首页普通版卡片和介绍页首屏使用「源码公开」标识，英文为「Source available」。普通版首屏标识可跳至源码与自部署说明，查看 GitHub 仓库、各应用目录、部署指南、贡献指南和[许可证正文](../../LICENSE)。[使用许可](../licensing.md)限制商业化，介绍页应清楚区分内部使用和对外提供的条件。

## Pro 功能导览与素材

- `packages/ui/home/pro-showcase.mjs` 将 12 张工作台截图按短片创作、3D 预演、视觉设计、后期与审片分组。选择组内操作切换大图和对应工具链接。放大后支持左右键、上一张、下一张及 Esc 关闭，窄屏可滑动查看细节。
- `pro-tools.mjs` 保存 8 类共 94 个入口，包含创作工具、项目、协作和学习页面。名称和路径对照 OpenFlower-pro 的 `web/src/catalog.ts` 与 `navigationModel.ts` 核对。调整入口时同时更新中英文名称、别名、路径和目录测试。搜索覆盖所有分类，清空后恢复原分类。
- `assets/pro-*.webp` 为隔离的本地 Pro 示例项目截图，已裁去账号导航。原图和三张分镜使用下方列出的示例素材。摄影棚展示布光参数，短片导演展示参考片节奏分析。制作截图和录屏没有调用付费生成服务。
- `assets/pro-edit-demo.mp4` 是约 22 秒的静音实机录屏，画面中的光圈指示鼠标位置。三张静态分镜各停留 3 秒，送入多轨剪辑后预览字幕与配乐轨，再导出 9 秒的初剪 MP4。播放器使用原生控件及 `preload="none"`，相邻文字说明操作步骤。替换或新增素材时同步更新 `index.mjs` 的静态资源映射和 Web 的 `CanvasHome.vue` 导入。

## 实现与预览

- `packages/ui/home/index.mjs` 负责页面选择、导航、标题与介绍、工具标签的鼠标和键盘交互、邀请参数和事件清理。通用元素在 `elements.mjs`。
- `editions.mjs`、`content.mjs` 保存中英文文案。`standard.mjs` 和 `pro.mjs` 分别渲染两版产品内容。`styles.css` 载入 `editions.css`、`pro.css`，支持移动端与减少动画偏好。
- Web 用 `apps/web/src/views/liblib/CanvasHome.vue` 承接三个路由，保留[授权登录导航规则](authorized-navigation.md)。访问根目录 `/` 时保留站点配置的默认首页，直接打开产品介绍页时仍停留在对应页面。
- 独立静态站执行 `pnpm dev:landing` 构建到 `apps/landing/dist` 并在 `http://127.0.0.1:4173/` 预览。修改源文件后重新构建。中文版已预渲染，禁用 JavaScript 后会依次列出各组工作台和工具，仍能切换截图与分镜、播放录屏和展开版本对比。静态资源在 `/home-ui/`，与页面地址分开。同域工作室路径仍需由 Web 应用承接。
- 验证时运行 `pnpm test:repository`、`pnpm --filter @openflower/web test`、Web 类型检查及 Web、Landing 构建。用浏览器检查直达、刷新、切换版本、语言、普通版工作室标签、Pro 分镜和桌面及手机布局。

## 主视觉来源

- 使用内置 `image_gen` 工具生成。
- `packages/ui/home/assets/flower-bloom.jpg`，409 KB，本地资源，无第三方图片或字体依赖。
- 生成后仅做 JPEG 格式压缩。原生成文件保留在工具输出目录。
以下为主视觉的生成提示词。

> Use-case: stylized-concept. Create a premium editorial art image for the OpenFlower AI creative workspace website, not a website screenshot. Landscape 3:2. A magnificent sculptural flower, petals made of folded translucent amber glass and brushed champagne gold metal, subtly tessellated into polygonal mosaic facets, opening like an organic starburst. At the center an intricate dark bronze seed head. A few small red-orange glass fragments suspended near its outer petals. Almost black warm charcoal studio background, sharply directional warm lighting, tactile reflections, analog fine grain, sophisticated gallery photography, ultra detailed physically plausible 3D rendering. Single sculptural bloom fills the center 80 percent of the frame, asymmetrical and visually striking. Luxury creative software campaign art. No text, no letters, no watermark, no logo, no border, no user interface, no purple gradients.

## 新版配图与提示词

以下配图均通过内置 `image_gen` 工具制作，转为 WebP 后存放在 `packages/ui/home/assets/`。普通版两张示例参考原有的 `flower-bloom.jpg`。Pro 主视觉 `blue-bloom.webp` 是原创构图，另外两张分镜参考这幅主视觉。

### `amber-fragrance.webp`

> Use-case: product-mockup. A new premium perfume campaign photograph for the image creation studio of OpenFlower. Use the reference purely as an art direction reference for the rich honey, amber glass and champagne gold petals. Horizontal 3:2. On a luminous warm ivory studio set with exquisite diagonal shadows, a small heavy faceted rectangular clear glass perfume bottle filled with golden amber liquid, with a round gold stopper and ivory unmarked square label, surrounded by a few luxurious crystalline amber flower petals and dramatic prismatic caustics. Top-down three-quarter product photograph, like an exclusive still life photographed for a design magazine. Bottle slightly tilted diagonally, entirely within the center 62% of the image, with a couple of out-of-focus folded glass petals at the edges. Crisp, tactile, airy, restrained modern composition, quiet luxury and beautiful natural reflections. Single photographic composition, no characters, no text or writing anywhere, no logo, no UI, no watermark, no borders.

### `amber-flight.webp`

> Use-case: stylized-concept. New shot for the same original short film The Amber Garden as the reference flower. A single tiny iridescent golden hummingbird in flight made of incredibly intricate gold filigree feathers and folded translucent glass, moving in from the left and hovering next to a huge blooming amber glass flower from the reference on the right, with outstretched wings frozen in the air, sunlit specks of pollen drifting in a ray of warm light. Side view close-up cinematic action still. Keep the entire bird in the middle left, clearly silhouetted. Dark rich chocolate-black garden behind, dramatic glowing rim light, ultra fine sparkling details, realistic depth of field with natural soft round bokeh and a few floating petals. Compelling cinematic widescreen composition, landscape 3:2. Glossy bronze and burnt honey, deep shadows. Sophisticated photoreal luxury motion design. Edge to edge artwork only. No text, no lettering, no watermark, no border or UI.

### `sea-wind.webp`

> Use-case: stylized-concept. Create the FIRST SHOT of the same original short film as the reference. Horizontal 3:2 edge to edge cinematic film still, no typography. A medium close-up in perfect profile of the same adult woman traveler with black windswept shoulder length hair, facing right with eyes gazing up in wonder. Wearing the same dramatic scarlet red coat, high collar, windswept. Poetic deep cobalt blue misty ocean beyond in soft focus, magnificent jagged rocks against a dark blue twilight sky like the reference. Dramatic pale blue light on her face coming in from the sky to the right, and a few delicate tiny points of amber light suspended in the wind. No visible giant flower yet. Hauntingly beautiful filmic color grade, analog film grain, high end magazine cinematic art direction. Single scene. No text, graphic, watermark, black bars or border.

### `drifting-petal.webp`

> Use-case: stylized-concept. Create a different shot from that same original short film. Insert shot, horizontal 3:2 close up photograph: one beautiful glowing transparent periwinkle blue silk flower petal with pearly veins, a few tiny golden flecks floating within it, hovering just above the relaxed outstretched upturned palm of the woman in the red coat, over the dark rippling cobalt ocean. The petal is the focus and light source. The hand enters from the left, in a luxurious scarlet sleeve. The woman's face and body are outside the frame. Tiny points of light, very shallow depth of field, same twilight blue ocean and soft misty backlighting as the reference, soft bokeh, no giant flower. Stunning surreal cinematic macro photo. Moody color grade and film grain. Single scene. No text, graphics, watermark, black bars or border.

### `blue-bloom.webp`

> Use-case: stylized-concept. A single cinematic editorial film still for a visionary creative studio. Wide horizontal 3:2 photograph. A tiny lone traveler seen from behind in a windblown scarlet coat at the exact center stands in a shallow reflective black sea at blue hour. They are looking up at a single impossibly monumental, otherworldly, open blue flower suspended just above the sea in front of them, filling the central 74 percent of frame. Its stunning flowing, sheer layered petals of luminous periwinkle and sapphire silk and gossamer glass billow out sideways like the fins of a dancing betta fish or an enormous delicate poppy, pearly veins with ice blue edges and a glimmering core of warm gold stamens. A few airborne petals, glowing mist. Photoreal landscape, fine rippling water reflecting the flower, jagged shadowy sea stacks on both sides framing it. Deep rich midnight black-blue sky, moody light diffused in sea fog, enchanting expressive detail. Grand sense of scale. Traveler silhouette small but clearly legible and entirely within middle 75 percent of image, brilliant back light behind the figure. Very dark sea in bottom 20%. Art-directed, hauntingly beautiful, asymmetric natural flowing movement, large format camera, filmic color grade, delicately fine film grain. Edge to edge artwork only. No text, titles, graphics, UI, border, logo, moon or watermark.
