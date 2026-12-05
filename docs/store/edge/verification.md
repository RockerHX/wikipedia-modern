# 上架验证记录

日期：2026-12-06。版本：0.3.1。此记录区分自动检查、真实 Chrome 安装检查与尚未执行的 Edge 检查。

## 已完成

- 开发构建：`pnpm build --mode development` 通过。
- 类型检查：`pnpm typecheck` 通过。
- 浏览器回归：`pnpm exec playwright test`，30 项通过，包含刷新、首帧遮罩、导航反馈和真实 BFCache 后退恢复。
- 新增分段 HTML 解析回归：解析暂停期间保留骨架，继续解析后生成完整目录，章节链接可跳转。
- 生产构建：`pnpm build` 通过。
- 生产构建首帧回归：`pnpm exec playwright test tests/first-paint.spec.ts`，6 项通过。
- 正式包 `content.js` 不包含开发工具条 DOM、检查器 DOM 创建代码或 `developmentLocale` 读写逻辑；部分未使用的字典标签可能仍在包内，不代表开发界面被创建。
- 扩展图标 16、32、48、128 像素；商店 Logo 300×300；PNG 均由 SVG 源稿直接栅格化，检查了透明边缘、尺寸和完整图形；截图均为 1280×800。
- 三语详细介绍长度在 250–10,000 字符范围内。

## 真实生产扩展检查

使用独立临时用户配置，在 macOS 上的 **Google Chrome for Testing 153** 中通过 `--load-extension` 加载 `dist`。没有模拟 `chrome.storage`，没有注入替代文章，也没有通过修改页面语言制作截图。视口 **1280×800**，缩放比例 1。

| 页面 | 实际页面语言 | 目录完整性 | 明暗截图、主题刷新持久化、原版恢复 |
| --- | --- | --- | --- |
| [Alan Turing](https://en.wikipedia.org/wiki/Alan_Turing) | `en` | 32 / 32 | 通过 |
| [艾伦·图灵（简体）](https://zh.wikipedia.org/wiki/艾伦·图灵?variant=zh-cn) | `zh-Hans-CN` | 19 / 19 | 通过 |
| [艾倫·圖靈（繁體）](https://zh.wikipedia.org/wiki/艾伦·图灵?variant=zh-tw) | `zh-Hant-TW` | 19 / 19 | 通过 |

目录总数包含“概览”和所有具有锚点的 h2/h3。检查确认没有开发工具条；往返原版界面没有改变文章文本。

首次真实安装检查暴露出早于正文解析完成生成目录的问题，现已通过等待 DOMContentLoaded 修复；截图已重新生成，未保留目录缺失的初稿。生产首帧检查还发现加载顶栏缺少原版按钮占位，已补齐以保持搜索和主题控件的位置一致。

## 尚需完成

- **Edge 实际安装测试**：本机未安装 Microsoft Edge，因此不能宣称已通过 Edge 兼容性验证。账号持有人需加载最终包，测试英文/简体/繁体、明暗主题、刷新、目录跳转、文章链接导航、浏览器后退及原版恢复。
- 曾尝试用 Playwright 在独立缓存安装 Edge；当前环境安装程序要求 sudo 密码，未能安装。没有变更系统浏览器或绕过管理员验证。
- 检查商店 Logo、截图及三语文案是否符合预期。
- 将隐私政策提交并推送到公开 GitHub 仓库后，验证政策链接在未登录时可访问。当前本地文件尚未发布。
- 在 Partner Center 上传最终 ZIP，按当前表单确认隐私声明及分类、市场，处理后台校验，再提交审核。

未创建发布标签、未推送、未提交商店审核。商店是否通过以 Microsoft 的认证结果为准。
