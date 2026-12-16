# 开发与贡献

这是一个使用 TypeScript、Vite 和原生 CSS 的 Manifest V3 扩展。以现有功能划分模块，不需要 React、后端或依赖注入框架。

## 目录与职责

| 文件 | 职责 |
| --- | --- |
| `src/content.ts` | 判断支持的页面，读取设置，装配功能并挂载界面 |
| `src/ui.ts` | 骨架屏、顶栏、搜索框、目录、章节高亮和开发工具条 |
| `src/i18n/` | 有类型约束的简体、繁体、英文文案和页面语言回退 |
| `src/theme.ts` | 明暗主题、设置保存、原版/新版切换与阅读位置恢复 |
| `src/inspector.ts` | 内容快照、可见性检查、报告与问题定位 |
| `public/styles.css` | 样式入口、加载顺序和打印规则 |
| `src/styles/` | 主题与布局、加载骨架、首页、正文、表格、图片、导航及开发工具的样式 |
| `public/manifest.json` | 扩展权限、页面匹配和内容脚本声明（包括首帧运行时机） |
| `public/_locales/` | Chrome 按浏览器语言选择的扩展名称与描述 |
| `tests/reading.spec.ts` | 浏览器行为回归与不同视口、主题的布局检查 |
| `tests/home.spec.ts` | 中英文首页、主题记忆、原版恢复和不支持页面的检查 |
| `.github/workflows/ci.yml` | 构建、测试、ZIP 打包与标签发布 |

界面以 Linear-inspired 为视觉方向，使用原生 CSS，不依赖组件库。主题样式应限定在 `body.wm-active` 下，避免影响原站；相邻维护提示（`.ambox`、`.tmbox`）作为独立信息块展示，之间保留 12px 垂直间距，并由浏览器测试覆盖。

`content.ts` 负责首帧和导航时机，等待页面解析后装配各模块。UI 在正式版顶栏或开发工具条中提供同一组视图切换操作。`theme.ts` 只依赖 UI 的类型，检查器自行管理快照和面板。入口把切回原版时的关闭动作绑定到检查器。模块不反向依赖入口。

Vite 从 `src/content.ts` 构建 `dist/content.js` 和独立的 `dist/styles.css`。样式入口中的 `@import` 在构建时合并，Chrome 按同一份 Manifest 在 `document_start` 加载两份文件。只有开发构建包含工具条、检查器及对应的 `development.css`。

修改样式时，在 `src/styles/` 下对应文件中维护组件和它的响应式规则。骨架屏与正式顶栏、侧栏共享的尺寸放在 `navigation.css`。新增公共样式文件时，在 `public/styles.css` 中按层叠顺序引入。

优先扩展现有职责明确的模块。只有独立行为或实际复用需求出现时再拆文件；不为单一函数创建通用层，也不按文件行数机械拆分。

首页与词条由入口分别识别。首页支持 `en.wikipedia.org` 和 `zh.wikipedia.org` 的 Vector 阅读页，使用原站的 `page-Main_Page` 标记（兼容 `mw-mainpage`），不依赖本地化页面标题。首页保留原 DOM，不生成词条目录或面包屑；首页和词条初始化时各自显示专用骨架，遮住原站首帧；错误时必须解除遮罩。`wm-mainpage` 的布局样式必须同时限定 `wm-active`，确保切回原版能恢复原站布局。开发检查器目前只用于词条，首页开发工具条仍可切换视图和预览语言。

## 国际化

页面内界面根据 `document.documentElement.lang` 选择文案：`zh-Hans` 用简体，`zh-Hant` 用繁体；没有脚本标记时，台湾、香港、澳门变体用繁体，其余中文用简体。其他语言和空值回退英文，原始文章内容不翻译。

开发版右下角工具条提供“自动（跟随页面）／简体中文／繁體中文／English”预览选择。选择后即时更新顶栏、目录与检查报告，并单独存入 `chrome.storage.local.developmentLocale`，刷新后保留。选“自动”恢复跟随当前页面语言；正式版忽略此设置，Chrome 中的扩展名称和描述也不受预览影响。

阅读界面和开发工具的文案分开导出，生产构建会移除开发文案。两套字典的类型均以 `src/i18n/en.ts` 为准，带数量的提示使用字典中的格式化函数。首次显示和预览切换共用同一套文案更新逻辑。新增语言时同时补充语言解析、预览选项、字典和测试。Chrome 元信息在 `public/_locales/` 中单独维护，`default_locale` 为 `en`。

## 开发与验证

使用 Node.js 22、pnpm 12.23.0，浏览器测试需要安装 Google Chrome。

自动化浏览器基线为桌面版 Google Chrome 的当前安装版本，Playwright 通过 `channel: "chrome"` 使用它。CI 在 Ubuntu 上安装 Chrome 后运行完整测试套件。Edge 可用于手动兼容性检查，但目前不属于自动化覆盖范围；Safari、Firefox 和移动版 Wikipedia 也未列为支持基线。

```sh
pnpm install --frozen-lockfile
pnpm build --mode development
pnpm typecheck
pnpm exec playwright test
pnpm build
```

在 `chrome://extensions` 加载 `dist`。修改源码后重新构建、重新加载扩展并刷新页面；要使用开发工具，最后一次构建应带 `--mode development`。

提交扩展改动前运行上述验证命令。浏览器测试使用本地夹具并模拟 `chrome.storage`，覆盖导航、主题持久化、原版恢复、内容检查以及宽窄布局；它们不验证 Chrome 安装流程。布局改动还需查看真实页面的原版/新版截图。

验证安装流程时，先运行 `pnpm build --mode development`，再在 Chrome 打开 `chrome://extensions`，启用开发者模式并加载项目的 `dist` 目录。访问一个 Vector 桌面版 Wikipedia 词条，检查新版布局、目录跳转和主题切换，再使用页面工具切回原版并确认正文恢复。需要验证发布包时改用 `pnpm build` 重新构建，然后加载同一目录；正式构建不应出现开发工具条或检查器。
涉及首帧、加载状态或 content script 时机的改动，额外运行首帧测试，并在真实刷新页面时确认没有原始白色布局闪现。

## 提交约定

使用 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)，本项目要求标题包含 scope：

```text
<type>(<scope>): <summary>

为什么修改，以及主要改动。已有代码重构应说明行为是否变化。

Tests: 实际执行的验证命令或结果
```

常用类型：`feat` 新增功能、`fix` 修复、`refactor` 重构、`test` 测试、`docs` 文档、`ci` 工作流、`build` 构建、`chore` 维护。scope 写实际受影响的模块，如 `content`、`theme`、`inspector`、`styles` 或 `ci`。标题简短、具体；正文可以用中文。

例如：

```text
fix(theme): restore the original Wikipedia color scheme

切回原版时恢复页面初始化时的主题，避免扩展深色样式残留。

Tests: pnpm typecheck; pnpm exec playwright test
```

可选用 Git 原生模板帮助填写标题、说明和验证记录：

```sh
git config --local commit.template .gitmessage
```

模板会在不带 `-m` 的 `git commit` 中打开，属于填写提示，不会校验或拦截提交。使用 `git commit -m` 或自动化提交时也必须遵守相同格式。历史提交和已发布标签保持不变。

## 发布

同步 `package.json` 与 `public/manifest.json` 版本，更新 `CHANGELOG.md`，验证后再创建与版本一致的 `v*` 标签。推送标签会触发 CI 并上传生产 ZIP 到 GitHub Release。模块重构本身无需立即发布新版本。
