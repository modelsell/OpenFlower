# 数据库迁移配置说明

本项目已配置为在开发环境自动同步实体字段到数据库，在生产环境使用手动迁移。

## 环境配置

### 开发环境 (NODE_ENV=development)
- **自动同步**: `synchronize: true`
- 实体字段变更会自动同步到数据库
- 适用于开发阶段快速迭代

### 生产环境 (NODE_ENV=production)
- **手动迁移**: `migrationsRun: true`
- 需要手动创建和执行迁移文件
- 确保生产环境数据安全

## 迁移命令

### 生成迁移文件
```bash
npm run migration:generate -- -n MigrationName
```

### 创建空迁移文件
```bash
npm run migration:create -- -n MigrationName
```

### 执行迁移
```bash
npm run migration:run
```

### 回滚迁移
```bash
npm run migration:revert
```

### 查看迁移状态
```bash
npm run migration:show
```

## 使用流程

### 开发环境
1. 修改实体文件 (*.entity.ts)
2. 重启应用，字段自动同步到数据库

### 生产环境部署
1. 在开发环境完成实体修改
2. 生成迁移文件: `npm run migration:generate -- -n UpdateEntityName`
3. 检查生成的迁移文件
4. 提交代码到版本控制
5. 在生产环境执行: `npm run migration:run`

## 注意事项

- 生产环境部署前务必备份数据库
- 迁移文件一旦执行不要随意修改
- 建议在测试环境先验证迁移文件
- 复杂的数据迁移建议手动编写迁移脚本

## 配置文件位置

- 数据库配置: `src/config/database.ts`
- TypeORM CLI配置: `ormconfig.json`
- 环境变量示例: `.env.example`
- 迁移文件目录: `database/migrations/`