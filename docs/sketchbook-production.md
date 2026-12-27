# 旅行绘本制作区与网站接入边界

制作区独立放在网站仓库旁的 `../sketchbook-studio/`，本机路径为 `/Users/hanruochong/WebstormProjects/sketchbook-studio`。资源组织和生成流水线见 [制作区入口](../../sketchbook-studio/README.md) 与 [工作流](../../sketchbook-studio/docs/workflow.md)。

原始照片、画风参考、调研、提示词、生成脚本、候选稿和审阅记录全部留在制作区。网站仅保留 `.agents/skills/produce-sketchbook-art/SKILL.md` 这个轻量入口，不将制作区加入 path alias、Next.js `public/`、npm 构建、CI 或运行时读取链路。网站现有已使用的图片和渲染资源不随制作区迁移。

## 成稿交接

- 用户认可画面并授权发布后，制作区将 `1760×1240` 透明 PNG 成稿放入对应卷册 `final/`；制作区发布脚本默认 dry-run，实际上传必须显式 `--publish`。
- 上传后通过公开链接核对内容，将已验证 URL、对象 key、SHA-256 等记录留在制作区 `publication/`。网站只消费稳定 URL 和展示元数据。
- 回填网站 `src/data/travel-sketchbook.ts` 的 `image`，按需同步 `coverImage`、`mobileImage` 和文案。新增画页保持 ID 唯一，`defaultPageId` 有效；新增卷册时再处理入口与路由。
- `href` 仅指向有效站内 `/blog/` 文章。图片链接不要写入 `sketchbookRenderer.js`；数据与渲染逻辑仍各自维护。
- 网站改动后执行相应的数据或类型检查，并检查画页加载、翻页和放大镜。Git 提交由用户控制。

制作区不包含网站凭据，也不复制 `/Users/hanruochong/Pictures/oss/AccessKey.txt`。本机上传复用现有 `tosutil` 配置。制作区当前没有成稿发布，川渝绘本仍处于视觉调研与审阅阶段。
