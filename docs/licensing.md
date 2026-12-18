# OpenFlower 许可说明

**简体中文** | [English](licensing.en.md)

当前项目自有且有权授权的内容使用 **OpenFlower 非商业用途与公开源码许可证 1.0（OF-NC-SA-1.0）**。这是自定义许可证的简称，不是已注册的 SPDX 标准许可标识。[根目录 LICENSE](../LICENSE) 为具有约束力的中文正文，[LICENSE.en](../LICENSE.en) 为英文参考译文；如有不一致，以中文正文为准。本页仅作说明。

## 规则

1. **内部使用可以闭源。** 个人与企业，包括营利性企业，可以内部使用和二次开发；无需公开内部修改。仅代表该组织进行内部研发或运维的受托人员适用正文中的内部使用边界。
2. **对外提供必须公开对应源码。** 免费发布修改版、安装包、镜像，以及向外部用户提供网站、API、托管服务，都要公开实际版本的完整源码、修改、构建和运行所需文件，并沿用同一许可证。登录限制或只让特定客户访问不会将外部服务变成内部使用。
3. **禁止商业化。** 本协议不授权销售软件、收费 SaaS/API、会员或调用量收费、贴牌、转售、打包收费及广告变现。仅回收成本或已公开源码，也不自动获得商业授权。超出范围须取得有权授权人的另行书面许可。
4. **不用公开秘密和业务数据。** 公开源码应提供必要的配置模板和运行说明，不应包含密码、用户资料、业务数据库或供应商密钥。独立第三方服务或仅通过通用协议通信的独立程序不因此被强制改为本许可证。

普通生成结果不会仅因由软件生成就适用软件源码许可证，相关内容、模型和素材的权利另行判断。这不允许以“输出不受限”为理由经营收费生成平台或其他商业化服务。

## 为什么没有改为 AGPL 或标准非商业许可证

OSI 的开源定义不允许按商业用途限制使用，因此本项目应称为 **source-available / 源码可用**，不能同时声称具备标准开源许可的商业自由。[OSI 定义第 6 条](https://opensource.org/osd)

AGPL/GPL 本身允许商业使用；附加全面禁商条款后不能继续声称使用未经修改的 AGPL/GPL。[GNU FAQ](https://www.gnu.org/licenses/gpl-faq.html.en#NoMilitary)

PolyForm Noncommercial 与 Internal Use 分别针对非商业或内部使用，但不能直接同时表达本项目所需的内部使用例外、公开网络服务源码义务及同协议要求。因此这里使用单独命名的定制文本，没有修改这些标准许可证后继续沿用其名称。[PolyForm 许可比较](https://polyformproject.org/licenses)

## 旧版本、上游与贡献

新协议不撤销以前已经合法授予的 MIT 等权利。已经取得旧版许可的人，仍可在原许可范围内使用相应内容。新协议也不会让 OpenFlower 自动取得历史贡献者或第三方内容的著作权；不能据此限制第三方代码的独立使用。

- 旧根目录 MIT 文本：[历史存档](../licenses/legacy/OpenFlower-MIT.txt)。该存档不对新修改追加 MIT 授权。
- Admin 的 fantastic-template 原始 MIT 声明：[THIRD-PARTY-LICENSE](../apps/admin/THIRD-PARTY-LICENSE)。
- Web 的 Snine 原始 MIT 声明：[THIRD-PARTY-LICENSE](../apps/web/THIRD-PARTY-LICENSE)。
- 两份第三方声明也完整包含在 [NOTICE](../NOTICE)，随发布物保留。

依赖和素材仍适用各自的许可证。对存在再授权限制或贡献者权限不明的内容，应先核验授权；本次文件切换不构成整仓库的权属审计。定制许可证正式发布前建议由法律专业人士审阅。

## 维护与发布

根目录 `LICENSE`、`LICENSE.en`、`NOTICE` 是维护源；中文正文与英文译文应同步维护。`pnpm license:sync` 同步各包中的许可证副本，`pnpm license:check` 检查一致性。各包采用 npm 支持的 `SEE LICENSE IN <filename>` 元数据，并实际随包携带该文件。[npm 配置说明](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#license)

Web/Admin 构建输出、Landing 静态目录包含中文 `LICENSE.txt`、英文 `LICENSE.en.txt` 和 `NOTICE.txt`。API 包包含 `OpenFlower-LICENSE.txt`、`OpenFlower-LICENSE.en.txt` 和 `NOTICE`，统一部署包还保留根目录中英文许可声明与历史 MIT 存档。保留许可证文本本身不能替代公开实际对应源码：对外部署者仍须在页面或服务文档中提供版本对应的公开源码地址。
