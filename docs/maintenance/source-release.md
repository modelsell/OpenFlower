# 源码发布检查清单

本清单用于评估拟发布的源码和托管仓库。工作区、提交历史、协作记录要分别审查。任一项仍有风险时，保持相关仓库私有。

## 1. 固定候选版本

记录仓库、分支和完整提交号。在不含本地配置的干净检出目录中执行以下命令，使用仓库指定的 Node.js 和 pnpm 版本。Docker 测试只使用新建的临时实例。

```bash
git status --short --branch
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm --filter @openflower/web test:canvas
pnpm typecheck
pnpm test:runtime
pnpm test:database
pnpm build
pnpm audit --audit-level low
```

按[贡献指南](../../CONTRIBUTING.md)确认所有应用的类型检查通过。核对发布包内容，确认未夹带环境文件、用户上传、私有媒体、日志、证书、数据库、备份或运维记录。浏览器可读取构建时写入前端的配置，所有 `VITE_*` 变量都应按公开信息处理。

## 2. 分开检查当前版本与远程历史

`pnpm security:check` 检查已跟踪文件和可提交的新文件。以下命令另外检查当前提交的归档，以及 GitHub 对当前身份可见的远程 Git 引用。使用 Gitleaks 8.30.1，在仓库根目录运行。临时目录内的镜像也可能含有敏感信息，检查完毕后按私有资料处理。

```bash
umask 077
review=$(mktemp -d)
mkdir "$review/source"
git archive HEAD | tar -xf - -C "$review/source"
gitleaks dir --redact=100 --config=.gitleaks.toml "$review/source"
git clone --mirror "$(git remote get-url origin)" "$review/history.git"
git --git-dir="$review/history.git" for-each-ref --format='%(refname)'
gitleaks git --redact=100 --config=.gitleaks.toml --log-opts="--all --full-history -m" "$review/history.git"
```

- 复核误报，只对明确的非敏感标识符设置精确例外。不要把匹配到的原文复制到报告中。
- 人工检查提交者信息、样例响应、提示词、个人资料、支付记录、联系二维码、私有地址、硬编码密码、签名 URL 和媒体元数据。检查应用是否会打印凭证或保存可恢复的密码。
- 检查 GitHub Issue、PR、评论、附件、Actions 日志、构建制品、Release、Wiki、Pages 和外部链接的访问权限。确认每个公开分支的实际许可证。
- 删除当前文件后，历史提交仍可能包含原文。GitHub 将 PR 引用设为只读。参阅 [GitHub 敏感信息清理指南](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)和[可见性变更说明](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)。

## 3. 处理风险并验收

- 按[安全策略](../../SECURITY.md)私下处置泄露，确认失效或轮换情况。对已部署的旧版本，检查日志访问和留存、使用过固定重置密码的账号以及可能保存密码的客户端。源码修改不会改变既有账号、终端、日志或供应商凭证。
- 若原历史无法公开，可保留原库私有，另从已审查的提交归档创建无历史快照。单独确认发布目标和授权后再执行。禁止把原库的分支、标签或镜像一起推到新库。
- 审核第三方代码、字体、图片、视频、示例和远程资源的授权，保留 [NOTICE](../../NOTICE) 与既有许可。核对[中文许可正文](../../LICENSE)、[英文译文](../../LICENSE.en)和包内副本。对外服务应提供与实际运行版本一致的可访问源码入口。
- 发布前复核提交号、默认分支和可见范围。发布后使用未登录身份复查源码、文档和下载内容，并确认私有资料仍受保护。
