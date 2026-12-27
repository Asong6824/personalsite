---
name: produce-sketchbook-art
description: 在独立的 sketchbook-studio 制作区创作、审阅旅行绘本；经授权后将成稿发布到 TOS 并接入网站。用于“制作绘本画页”“生图并上传到 OSS”“替换手绘本图片”等请求。
---

# 旅行绘本制作入口

绘本制作区位于网站仓库旁的 `../sketchbook-studio/`，本文件只负责发现和进入制作流程。

1. 读取 [制作区 AGENTS.md](../../../../sketchbook-studio/AGENTS.md) 和 [制作 skill](../../../../sketchbook-studio/.agents/skills/produce-sketchbook-art/SKILL.md)，按其中约定操作。相对路径以本文件所在目录为基准。
2. 参考图、生成脚本、提示词、候选稿和审阅记录全部保存在制作区。网站的 `src/`、`content/`、`public/` 不接收中间态，也不导入制作区文件。
3. 仅在用户授权发布成稿时，读取 [网站接入约定](../../../docs/sketchbook-production.md) 和 `src/data/travel-sketchbook.ts`，完成经过验证的 TOS URL 与必要元数据回填。

如果同级制作目录缺失，先定位它的实际位置；不要把制作流水线重新写回网站仓库。
