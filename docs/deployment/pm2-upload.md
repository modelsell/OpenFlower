# PM2 自动打包上传

此脚本参考 `new-api` 的 release 发布方式，只负责本地构建、上传代码与配置、版本切换、PM2 重载、健康检查和异常回滚，不安装或修改 Node.js、PM2、Caddy、MySQL、Redis。

## 服务器前提

服务器需提前具备：

- Ubuntu 22.04
- Node.js 24.20.0、pnpm 12.3.4
- PM2，并已配置随系统启动
- Caddy 已配置 Web/Admin 静态目录和 `/api` 反向代理
- MySQL、Redis 已创建好数据库、账号和密码

Caddy 的稳定目录应指向：

- Web：`/www/wwwroot/openflower/current/apps/web/chat-dist`
- Admin：`/www/wwwroot/openflower/current/apps/admin/admin-dist`
- API：反向代理到 `127.0.0.1:9522`

首次生产建库与历史迁移约束见[数据库维护](../maintenance/database.md)。此发布脚本面向已初始化的数据库。

## 本地配置

安全模板位于 `deploy/.env.deploy.example`。本机私有配置位于 `deploy/.env.deploy.local`，该文件已被 Git 忽略：

```bash
cp deploy/.env.deploy.example deploy/.env.deploy.local
chmod 600 deploy/.env.deploy.local
```

包括 `pnpm deploy:build` 在内的发布命令都会加载本地部署配置。脚本会执行配置文件中的 Shell 表达式，只使用自己维护的配置。单独验证源码构建可运行 `pnpm build`。

新建环境时，可分别执行 `openssl rand -hex 32` 和 `openssl rand -base64 32` 生成独立的 `JWT_SECRET` 和 `MODELSELL_CREDENTIAL_ENCRYPTION_KEY`，通过受保护的渠道保存。升级已有环境时须保留原加密密钥。替换它之前要完成已有凭证的数据迁移和恢复验证。

启用私有音频时，设置 `OPENFLOWER_PRIVATE_MEDIA_DIR` 指向发布目录和 Web 根目录以外的持久化目录，按需设置 `OPENFLOWER_MEDIA_ORIGIN`。切换已有环境前，先按[私有音频迁移说明](../../apps/api/scripts/private-media-migration.md)备份、迁移并验证。启用阿里云滑块时，按[开发环境说明](../development/environment.md)同时配置 Web 构建变量和 API 变量。

必须配置 SSH、服务器目录、MySQL、Redis、JWT 和凭证加密密钥。仅启用 Modelsell SSO 时才需要 SSO 信息。推荐使用 `DEPLOY_SSH_KEY`；如果使用密码，填写 `DEPLOY_PASSWORD` 并在本机安装 `sshpass`。

`MODELSELL_SSO_CLIENT_SECRET` 必须与 Modelsell/new-api 的 `OPENMOSAIC_SSO_CLIENT_SECRET` 完全一致。

## 使用方法

```bash
# 本地构建 + 上传代码和配置 + 发布
pnpm deploy

# 只在本地构建发布包
pnpm deploy:build

# 上传已有发布包，不更新服务器 .env
pnpm deploy:upload

# 只更新服务器 .env 并重载 PM2
pnpm deploy:config
```

发布包固定生成到 `build/openflower/openflower-release.tar.gz`。

## 发布与回滚

服务器结构：

```text
/www/wwwroot/openflower/
├── .env
├── current -> releases/<release-id>
├── releases/
└── shared/public/service_file/
```

每次发布会：

1. 本地构建 API、Web、Admin。
2. 上传发布包和运行配置。
3. 在新 release 目录安装 Ubuntu 对应的 API 生产依赖。
4. 原子切换 `current` 并执行 `pm2 startOrReload`。
5. 检查 `http://127.0.0.1:9522/api/config/queryFronet`。
6. 健康检查失败时自动恢复上一 release 和上一份 `.env`。
7. 成功后仅保留 `DEPLOY_KEEP_RELEASES` 个版本。

脚本不备份或恢复数据库。生产环境固定 `DB_SYNC=false`，但 API 会运行仓库内已有的 TypeORM migrations，因此数据库迁移应保持向后兼容。

PM2 日志：

```bash
pm2 status
pm2 logs openflower-api
```
