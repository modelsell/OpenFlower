# OpenFlower 品牌迁移

项目显示名称、工作区包名、前后台组件、静态首页、邮件默认文案、部署脚本统一使用 OpenFlower。包作用域为 `@openflower`，发布入口为 `scripts/deploy-openflower.sh`。

## 已有部署

运行配置使用 `OPENFLOWER_CORS_ORIGINS`、`OPENFLOWER_SWAGGER_ENABLED`、`OPENFLOWER_ADMIN_EMAIL` 和 `OPENFLOWER_ADMIN_PASSWORD`。API 与发布脚本继续兼容对应的 `OPENMOSAIC_*` 变量；新变量优先，显式空值也不会回退。管理员邮箱和密码必须使用同一组变量。Compose 同时识别新旧 HTTP 端口变量。

发布脚本会把规范化后的同一组值同时写入新旧变量，兼容先发布配置和回滚到旧 API 的情况。

已有部署应继续显式配置原来的 `DEPLOY_REMOTE_DIR`、`DEPLOY_PM2_APP_NAME`、`DB_DATABASE`、`DB_USER`、端口和存储卷。品牌更名不会迁移数据库、修改密码、移动上传文件或重命名正在运行的进程。本地配置只更新品牌变量名和管理端标题，原有连接参数保持有效。

`RenameDefaultBrandToOpenFlower1788566400000` 迁移只更新仍等于旧版默认值的网站名称、标题及注册邮件文案，保留自定义内容。生产环境启动时通过现有 TypeORM 迁移流程执行，随后加载配置缓存；开发环境可运行 API 的 `migration:run`。

## 兼容标识

以下旧名称有明确的协议或数据兼容用途，不属于产品显示品牌：

- 外部 new-api 仍提供 `/api/integrations/openmosaic/*`，并读取 `OPENMOSAIC_SSO_CLIENT_SECRET` 和 `OPENMOSAIC_SSO_REDIRECT_URIS`。本项目继续使用这些真实接口；自身变量保持 `MODELSELL_SSO_*`。
- 原有 `@openmosaic.local` 账号保持原用户 ID、余额和凭证；缺少绑定时兼容旧邮箱回查。新建内部账号使用 `@openflower.local`。
- 顶部导航默认显示，仅在 iframe 内且本次登录凭证含有效的 `loginSource: authorized_site` 时隐藏；同一账号独立打开 OpenFlower 仍显示导航。旧的 `openmosaic_embedded`、`openflower_embedded` 浏览器标识不影响布局。
- 管理端的 `/openmosaic` 路径保留为 `/openflower` 的别名，已有书签继续可用。
