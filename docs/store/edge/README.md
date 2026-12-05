# Edge 商店首次上架

当前准备版本：**0.3.1**。B2 双书页图标已确定。此目录是提交材料，不表示扩展已经通过商店审核。

## 材料对应

| 后台位置 | 使用材料 |
| --- | --- |
| Packages | 生产构建生成的 `wikipedia-modern-0.3.1-edge.zip`；ZIP 根目录必须包含 `manifest.json` |
| Availability | 为验证自然使用量选择 Public；按目标选择市场，默认全部市场 |
| Properties | 选择最接近阅读工具的分类，例如可用的 Productivity；主页和支持链接见各语言文案 |
| Privacy | [权限及数据声明](privacy-fields.en.md)、[三语隐私政策](../../../PRIVACY.md) |
| Store listings：English | [英文介绍](listing.en.md) |
| Store listings：简体中文 | [简体介绍](listing.zh-CN.md) |
| Store listings：繁體中文 | [繁體介紹](listing.zh-TW.md) |
| 每种语言 Logo | [300×300 PNG](logo-300.png)，可在后台 Duplicate 复用 |
| Screenshots | `screenshots/` 下通过真实页面检查的截图；推荐 1280×800，后台最多 6 张 |
| Notes for certification | [英文审核步骤](reviewer-notes.en.md)，只粘贴正文 |

名称和短描述由扩展包中 `_locales` 的内容提供，三种语言详细介绍均需填写。推广横幅和视频首次提交可不提供。

## 图标

原创 B2：深绿底、米白左页、薄荷绿右页；保留两个连续色块。可编辑源文件为 [icon.svg](../../../public/icons/icon.svg)，扩展使用同目录下的 16、32、48、128 像素 PNG，商店使用本目录的 300 像素 PNG。均从同一矢量稿导出，透明圆角外缘，无外部字体或下载素材。

## 构建与打包

在仓库根目录执行：

```sh
pnpm install --frozen-lockfile
pnpm build --mode development
pnpm typecheck
pnpm exec playwright test
pnpm build
```

最后一个命令必须为生产构建。然后将 `dist` 内部文件压缩，而不是压缩 `dist` 外层目录：

```sh
cd dist
zip -r ../wikipedia-modern-0.3.1-edge.zip .
```

ZIP 是本地产物，不应提交到仓库；可移到仓库外保存。开发版本、测试输出、源码、商店文案不放进扩展 ZIP。`public/` 中的图标会被 Vite 自动复制到生产包。

## 提交前确认

- 隐私政策推送后，确认 https://github.com/RockerHX/wikipedia-modern/blob/main/PRIVACY.md 可在未登录时打开。当前本地文档本身不构成发布。
- 用 Edge 的 `edge://extensions` 打开开发者模式，加载最终 `dist`，测试英文、简体、繁体，明暗主题、刷新、词条跳转、后退和原版恢复。
- 检查真实安装的正式版没有开发工具条、检查器或语言预览选择器。
- 浏览器本地夹具测试不等同于 Edge 扩展安装测试。尚未执行的项目必须保持待确认，不在材料里宣称已通过。
- 截图应展示真实条目，不使用本地测试夹具；截图中的 Wikipedia 内容和图片保留其原有许可，记录来源。
- 商店隐私勾选应与具体问题及当前行为一致；扩展会在本地访问 DOM，不能宣称“完全不访问任何数据”。
- 使用 GitHub Issues 作为公开支持入口，无需公开个人邮箱。后台账号验证、发布者身份和市场选择由账号持有人确认。
- 上传材料前检查 [验证记录](verification.md)。Git 提交、推送、GitHub Release 与商店审核提交是不同操作。

## 官方依据

- [注册开发者账号（免费）](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account)
- [发布流程、隐私字段、图片及语言要求](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension)

官方当前说明：商店 Logo 推荐 300×300、最低 128×128；截图可选，支持 1280×800 或 640×480，最多 6 张。每种语言详细介绍 250–10,000 字符。审核时以后台最新校验结果为准。
