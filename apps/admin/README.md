# OpenFlower Admin

OpenFlower 的后台管理应用，用于管理创作能力、项目与画布、用户增长、套餐、支付、订单和平台配置。

## 本地开发

先按照[根目录快速开始](../../README.md)启动 MySQL、Redis 和 API。如果只需单独启动管理端，请在仓库根目录执行以下命令。

```bash
pnpm install --frozen-lockfile
pnpm dev:setup
pnpm --filter @openflower/admin dev
```

默认环境变量示例：

```env
VITE_APP_API_BASEURL=http://127.0.0.1:9522/api
VITE_BASE_PATH=/
VITE_OPEN_PROXY=false
VITE_APP_TITLE=OpenFlower Admin
```

## 构建与检查

```bash
pnpm --filter @openflower/admin test
pnpm --filter @openflower/admin build
```

项目整体许可和第三方组件说明见仓库根目录的 `LICENSE` 与 `NOTICE`。
