# Wikipedia Modern

[English](README.md)

一个浏览器扩展，为 Wikipedia 带来简洁、现代的词条阅读体验。

[GitHub Releases](https://github.com/RockerHX/wikipedia-modern/releases) · [更新日志](CHANGELOG.md) · [贡献指南](CONTRIBUTING.md) · [隐私说明](PRIVACY.md) · [Edge 上架材料](docs/store/edge/README.md)

## 功能

- 深色和浅色主题，并在本地保存主题选择。
- 词条目录、当前章节高亮和 Wikipedia 搜索。
- 优化正文排版、信息框、表格和折叠导航模板样式。
- 信息框分组与传统数据表跟随主题，图片与图片集适配窄窗口，并保留维护提示的状态标识。
- 现代化英文和中文 Wikipedia 首页，提供主题卡片和随窗口宽度调整的分栏布局。
- 可随时切回 Wikipedia 原版界面。
- 插件界面支持英文、简体中文和繁体中文，并跟随页面语言；其他语言回退为英文。
- 词条和首页分别显示与各自布局相符的骨架和进度反馈，避免原站布局闪现。

## 安装

下载并解压一个版本。在 Chrome 中打开 `chrome://extensions`，启用“开发者模式”，然后选择“加载已解压的扩展程序”并选中解压后的文件夹。Microsoft Edge 可在 `edge://extensions` 中按相同步骤安装。

Edge 商店上架材料正在准备中，目前尚无商店安装链接。

## 开发

需要 Node.js 22 和 pnpm 12.23.0。运行浏览器测试需要安装 Google Chrome。

```sh
pnpm install --frozen-lockfile
pnpm build --mode development
pnpm typecheck
pnpm exec playwright test
```

将 `dist` 文件夹作为未打包扩展加载。开发构建包含页面切换工具和视觉检查器；运行 `pnpm build` 会生成不含这些开发工具的正式构建。

开发工具条中的语言选择器可在当前词条预览英文、简体中文或繁体中文。选择会在刷新后保留；选择“自动”即可重新跟随词条语言。

扩展支持桌面 Vector 词条页，以及英文和中文 Wikipedia 首页（`en.wikipedia.org`、`zh.wikipedia.org`，含中文语言变体）。其他语言首页、编辑页、讨论页、搜索页、分类页和其他皮肤保持原有布局。支持桌面浏览器的窄窗口，不包含移动版 Wikipedia 皮肤适配。

## 发布

向 `main` 推送代码或提交 Pull Request 时，CI 会运行构建、类型检查和浏览器测试。推送 `v*` 标签会运行相同检查，并将 `wikipedia-modern.zip` 发布为 GitHub Release 附件。

## 预览

[深色主题](docs/preview-dark.jpg) · [浅色主题](docs/preview-light.jpg)
