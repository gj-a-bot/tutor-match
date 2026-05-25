# Vercel 部署清单

## 环境变量（Project → Settings → Environment Variables）

| 变量 | 必填 | 说明 |
|------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | 是 | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 是 | 匿名公钥 |
| `SUPABASE_SERVICE_ROLE_KEY` | 是 | 服务端 API（勿暴露到客户端） |
| `NEXT_PUBLIC_APP_URL` | 建议 | 生产站点 URL，如 `https://xxx.vercel.app` |

`NEXT_PUBLIC_APP_BUILD_ID` 由 `next.config.mjs` 在 Vercel 构建时自动写入（`VERCEL_GIT_COMMIT_SHA`），用于微信 WebView 版本检测，无需手动配置。

## 平台能力（Next.js on Vercel 默认开启）

- **Gzip / Brotli**：`compress: true`
- **图片优化**：`next/image` + `images.formats`
- **Edge**：按需；静态资源 CDN 由 Vercel 自动处理

## 生产稳定性

- `GlobalChunkRecovery`：Chunk / 动态 import 失败自动刷新（最多 2 次）
- `BuildVersionGuard`：新版本部署后 buildId 变化自动刷新（微信缓存）
- 聊天页 `dynamic import` + `ssr: false`，减小首屏 chunk
- 未读 Realtime 仅在 `(public)` / `admin` layout，不进入根 layout

## 部署后自测

1. 家长/学生登录 → 客服发消息 → Tab 未读红点
2. 发布新版本后，微信内打开旧页面应自动刷新或提示恢复
3. 弱网下打开「消息」页，不应长期白屏（应有 loading / 自动 reload）
