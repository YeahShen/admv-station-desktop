# client

pnpm monorepo 工作区。

## 目录结构

```text
.
├── apps/
│   └── web/          # 应用示例 @client/web
├── pnpm-workspace.yaml
└── package.json
```

## 常用命令

```bash
pnpm install          # 安装全部工作区依赖
pnpm dev              # 运行 apps/web
pnpm test             # 运行所有包的测试
pnpm -r build         # 运行所有包的 build 脚本（存在时）
pnpm --filter @client/web test      # 只对某个包执行命令
```

## 新增包

- 应用放在 `apps/<name>/`，包名使用 `@client/<name>`。
