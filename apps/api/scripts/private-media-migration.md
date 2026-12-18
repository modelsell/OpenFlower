# 私有媒体切换与历史对象核验

## 发布前

将 `OPENFLOWER_PRIVATE_MEDIA_DIR` 设为 API 可读写的持久目录。宿主目录使用 API 运行 UID/GID 和 0700 权限，容器重建后挂载同一目录，目录不得位于 Web 根目录或任何 CDN 源站的可读路径。把该目录与数据库、签名配置加入同一恢复点的加密备份，并在隔离环境实测恢复。保持现用 JWT 签名配置。浏览器播放地址有效期 15 分钟，异步上游读取地址有效期 1 小时。使用异步转写与声音克隆的站点将 `OPENFLOWER_MEDIA_ORIGIN` 设为 API 对外 HTTPS 根地址。反代应保留签名查询参数和 Range，避免缓存此路由，并从访问日志中剔除查询字符串。

正式 Compose 把名为 `private-media` 的卷挂载到 API 的 `/app/private-media`，新卷由镜像初始化为 `node:node`、权限 `0700`。如果旧容器已经接收过音频，首次切换前先备份旧配置的私有目录（默认 `/app/private-media`），在停写窗口内将其文件和权限迁入新卷并核对文件数量与摘要，然后再重建 API。后续部署沿用同一 Compose 项目与卷，并将该卷加入备份。需要上游读取音频时，在 `apps/api/.env` 设置 `OPENFLOWER_MEDIA_ORIGIN` 为本站的公网 HTTPS 源地址。

先让正在处理的视频高清任务完成，或凭独立创建流水补录旧任务 ID 和所有者；应用会拒绝没有归属记录的旧任务结果。上线前执行新增数据库迁移，验证 `enhanced_video_owner`。含音色管理的版本还需迁移 `audio_voice.creationVerified`，历史记录须能关联同用户、同通道的成功创建结果。未能核验的旧音色需凭独立记录核对后恢复。开发树 Modelsell SSO 还依赖 `1794182400000-AddModelsellSupplierGroup`。

核实已启用的出站业务目的地。生产音频、音乐和自建 Chevereto 分别从 `OPENFLOWER_AUDIO_ORIGINS`、`OPENFLOWER_SUNO_ORIGINS`、`OPENFLOWER_CHEVERETO_ORIGINS` 读取运营方批准的 HTTPS 源；填写按逗号分隔的完整 origin。小米 MiMo、Modelsell、自定义对话沿用各自已有受信源。批量绘图所用 OSS 桶须私有，任务角色需要检查桶 ACL、写入/读取指定前缀和设置对象 ACL。打包函数写入的 ZIP 必须继承私有 ACL，并限制在批准的业务源。检查域名、CDN 策略以及历史 ZIP／裁剪图对象级 ACL。

## 历史音频

以下各步先在隔离恢复库和独立导出的对象副本上完成，再由运营方使用相同数据范围处理在线数据。脚本位于 API 的 `scripts/migrate-private-audio.cjs`，使用该服务已有的 `DB_HOST`、`DB_PORT`、`DB_USER`、`DB_PASS`、`DB_DATABASE`，以及 `mysql2`。CLI 从本地受控暂存目录读取音频字节。

1. 在 API 目录运行 `node scripts/migrate-private-audio.cjs --inventory /restricted/audio-inventory.json`。输出逐条标明表、行、所有者、列和 JSON 子路径，记录旧引用 SHA-256 和去掉查询字符串的对象定位。清单以 0600 新建。支持只有 `audio_generation.audioUrl` 的旧结构，并自动覆盖已有 `audio_generation.requestMetadata` 中音频／参考音频、`resultMetadata.outputs[].audioUrl` 及 `audio_voice` 的样本／参考音频。
2. 按数据库、对象存储/本机副本和上传时间核对归属。使用可信存储备份或管理端把经核实的源文件导出至私有 staging 目录，以内容 SHA-256 命名每个文件。在受限的清单副本中保留核实条目，补 `objectSha256` 和实际格式 `ext`。同一对象在多个字段出现时保留每一条。将用户自行填写的外链、归属不明、源字节缺失或格式不明条目单列人工复核。
3. 从 API 目录执行 `node scripts/migrate-private-audio.cjs --check /restricted/confirmed.json /restricted/staging`。检查会比对旧引用、当前行所有者和实际保存字节。核对条数后以相同参数执行 `--apply`。程序逐项将字节装入私有目录并核验哈希，随后在事务中锁定该行、复核原引用和归属，再写入稳定私有引用。中断可按同一清单重试。冲突须重新核验。旧源对象继续保留在原位置，便于恢复和核对。
4. 从所有者会话试听和测试 Range，确认响应的 `Cache-Control: private, no-store`。用另一个合成账户验证不能从记录接口获取他人的播放链接，验证无签名／过期请求被拒。重新导出新清单并核对旧引用、已私有和未决数量。另行清点没有数据库引用的已删除任务、历史暂存样本、提供商备份/旧版本和 CDN。
5. 在有可恢复私有副本、归属验收和保存期记录后，通过各自存储管理面撤下已匹配旧对象的公开 ACL 或公开副本，并清 CDN；逐类验证旧无签名地址不可读取。历史批量图 ZIP、临时图和裁剪图也需逐项治理。批量任务详情仍可含来自第三方生成服务的原始链接，其有效期和访问策略由发行方控制。

回退应保留私有卷和数据库迁移后的数据，回到能够读取私有引用的已验证 API；若必须恢复数据，使用同一恢复点的数据库、私有文件和配置。迁移程序保持旧源副本，恢复旧引用的审批与复核也需逐行核对，避免覆盖上线后新建或已修改的业务记录。
