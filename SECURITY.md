# 安全问题报告 · Security policy

请私下报告安全问题。仓库的 **Security → Advisories** 中如有 **Report a vulnerability**，请使用该入口。私有仓库或入口不可用时，请使用已有的维护者私密联系渠道。没有私密渠道时，可向维护者索取联系方式，先不要提供漏洞细节。

请附上受影响的版本或提交、影响范围，以及使用虚构数据的最小复现步骤。请勿将凭证、用户内容、完整请求头、付款记录、签名链接或未打码截图放进 Issue、PR、CI 日志或报告中。

发现可能泄露的密钥时，先让密钥所有者吊销或轮换，再检查提交历史、分支、PR、制品和日志。仅删除当前文件无法消除旧版本中的副本。正在使用的加密密钥需要先做好数据迁移和恢复验证。

## Reporting privately

Use **Security → Advisories → Report a vulnerability** when available. Otherwise use an established private channel with a maintainer. If you have no private channel, ask for one without sharing technical details. Keep vulnerabilities out of public issues and pull requests.

Include the affected revision, impact and a minimal reproduction with synthetic data. Omit credentials, customer content, raw request headers, payment records, signed URLs and unredacted screenshots from reports and logs.

If a credential may have leaked, notify its owner, revoke or rotate it, and review history, branches, pull requests, artifacts and logs. Plan and test data recovery before replacing an encryption key. See the [release checklist](docs/maintenance/source-release.md) for the separate history review.
