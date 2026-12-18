# Changelog

## [1.3.0] - 2026-12-18

### Changed

- Reduce startup layout work and streamline active-section tracking while preserving fragment navigation and reading position.
- Organize article startup, reading controls and component styles into focused modules without changing the reading interface.
- Expand regression coverage for view changes and cancelled navigation.

### 中文

- 减少初始化布局计算和当前章节追踪开销，保留锚点导航与阅读位置。
- 按职责整理页面初始化、阅读控件与组件样式，保持现有阅读界面。
- 补充视图切换及取消导航的回归测试。

## [1.2.2] - 2026-12-16

### Added

- The table of contents and active-section highlighting now include headings down to level six, with indentation for each level.

### Fixed

- The header search box opens Wikipedia's full-text search results and preserves the query.
- On right-to-left pages, the sidebar, article spacing, section indentation and notice accents follow the reading direction.

### Changed

- Softened the light and dark themes and adjusted the contrast of text on colored table cells while preserving the original color markers.

### 中文

- 目录和当前章节高亮支持二级至六级标题，按层级缩进。
- 修复顶栏搜索，按回车后进入 Wikipedia 全文搜索结果页并保留查询词。
- 在从右向左阅读的页面上，侧栏、正文留白、目录缩进和提示强调线随阅读方向调整。
- 调整深浅主题，让背景色更柔和，改善彩色表格单元格的文字对比度，并保留原始颜色标记。

## [1.2.1] - 2026-12-16

### Fixed

- Restore compact city infobox spacing and square image edges while keeping image groups aligned with the reading theme.
- Theme inactive consulate rows so their text stays readable in dark and light modes, while preserving their state and original-view colors.
- Refine article notice hierarchy and vertically align the notice icon with multiline text.

### 中文

- 恢复城市信息框紧凑的表格间距和图片直角边缘，使组合图片与阅读主题保持一致。
- 让已闭馆等领事机构状态行适配深浅主题并保持文字可读，同时保留状态标记和原版配色。
- 调整条目提示的视觉层级，并使图标与多行文字垂直居中。

## [1.2.0] - 2026-12-15

### Fixed

- Theme article infobox titles and sections, and remove repeated floating, borders and padding from nested infoboxes and pronunciation tables.
- Theme legacy data tables identified by their border attribute, header cells and absence of classes, keep links readable in dark mode, and align headers with their columns. Wide tables and their side-by-side containers scroll locally while layout tables and inline status colors remain intact.
- Contain modern and legacy thumbnail widths in narrow windows, align image margins with their placement, and theme multiple-image cards, image corners, row spacing and packed gallery captions and borders without rebuilding the original content.
- Theme disambiguation and main-article notices as cards, and unify maintenance notice spacing and icons with a narrower status stripe that retains content and style warning colors in dark mode.

### 中文

- 信息框标题和分组栏跟随深浅主题，嵌套信息框与标音子表不再重复继承浮动、边框和留白。
- 适配无 class、带边框属性和表头的传统数据表，修复夜间链接可读性及表头列对齐；宽表与并排容器在自身区域滚动，保留布局表及内联状态色。
- 新旧图片容器适配窄窗口，按图片位置调整留白，统一组合图卡片、图片圆角与行间距，完善 packed 图片集的图注与边框，保留原始内容结构及链接。
- 消歧义与主条目提示使用主题卡片；统一维护提示留白与图标，收窄状态色条，并保留夜间内容和格式提示的状态色。

## [1.1.0] - 2026-12-15

### Added

- Modern layouts for the English and Chinese Wikipedia main pages using the desktop Vector skin, with themed content cards and columns that stack in narrow windows.
- Main pages share search, saved dark or light themes, and the original-view switch with article pages. Wikipedia's content, links, images, and interactions stay in place.

### Fixed

- Show a main-page skeleton with a welcome banner and content cards while initializing, preventing the original white layout from flashing. Main pages do not create an article breadcrumb or contents sidebar.
- Leave unsupported main pages, editing pages, discussion pages, and other skins in their original layout.
- Remove the duplicate inner table border from the Chinese main page's site links card; switching to the original view restores it.
- Give participation and tips their own themed cards, center the site links, and space the sister projects logo and introduction inside their card.

### 中文

- 新增英文和中文 Wikipedia 桌面 Vector 首页适配，统一内容卡片与深浅主题，窄窗口下栏目纵向排列。
- 首页支持搜索、主题记忆和切回原版；保留 Wikipedia 原有文字、链接、图片与交互。
- 首页初始化时显示欢迎区域和内容卡片的专用骨架，避免原站白色布局闪现；首页不生成词条面包屑或文章目录。
- 其他语言首页、编辑页、讨论页和其他皮肤保持原有布局。
- 去掉中文首页站点链接卡片内重复的表格边框，切回原版时恢复原站样式。
- 统一参与区与提示区的卡片和图文间距，居中排列站点链接，并将姊妹项目 logo 与说明文字放回卡片内部留出间隔。

## [1.0.0] - 2026-12-09

### First stable release

Wikipedia Modern brings a focused, modern reading layout to supported Wikipedia Vector articles.

- Read with a responsive article outline that tracks the current section, plus Wikipedia search and a one-click return to the original view.
- Choose dark or light mode; the preference is saved locally. The extension interface follows English, Simplified Chinese, or Traditional Chinese page language.
- Keep Wikipedia article content and interactions, including links, citations, infoboxes, tables, formulas, and collapsible navigation.
- Refine article notice spacing and normalize header and footer typography across languages.
- Match succession tables and collapsed or expanded navigation boxes to both reading themes, with consistent colors, borders, and rounded corners.

### 中文

Wikipedia Modern 正式版为受支持的 Wikipedia Vector 词条提供简洁现代的阅读界面。

- 提供响应式目录和当前章节高亮、维基百科搜索，以及一键切回原版界面。
- 支持深色与浅色主题并在本地保存选择；扩展界面跟随英文、简体中文或繁体中文页面语言。
- 保留维基百科原有正文与交互，包括链接、引用、信息框、表格、公式和折叠导航。
- 调整条目提示框间距，并统一不同语言下的顶栏行高和页脚字号。
- 统一深浅主题下的记录表和折叠/展开导航框配色、边框与圆角。

## [0.3.1] - 2026-12-09

### Added

- Original two-page book icon for the extension and store listing.
- English, Simplified Chinese, and Traditional Chinese Edge listing copy, privacy policy, and submission guidance.

### Fixed

- Wait for the article HTML to finish parsing before building the contents sidebar, so streamed pages include all sections.
- Reserve the original-view control's space in the production loading header to keep search and theme controls aligned.

### 中文

- 新增原创双书页图标，用于扩展和商店展示。
- 准备 Edge 商店的英文、简体中文、繁体中文介绍、隐私政策与提交指南。
- 等待词条 HTML 解析完成后再生成目录，避免分段加载时遗漏后续章节。
- 为正式版加载顶栏补齐原版按钮占位，避免搜索框和主题按钮在加载结束时横向跳动。

## [0.3.0] - 2026-12-06

### Fixed

- Replace the abrupt loading spinner with a skeleton page, progress indicator, and staged transition into the reading view.
- Show loading feedback immediately when opening another article, and clear stale overlays when returning through browser history.
- Align the loading header with the reading header to prevent controls from jumping during the transition.

### 中文

- 将突兀的加载转圈改为骨架屏、进度条和分区渐进显示。
- 打开其他词条时立即显示加载反馈，并在浏览器后退恢复页面时清除残留遮罩。
- 对齐加载顶栏与阅读顶栏，避免切换时控件跳动。

## [0.2.0] - 2026-12-05

### Added

- Complete English, Simplified Chinese, and Traditional Chinese interface translations, including development inspector warnings.
- Localized Chrome extension names and descriptions using the browser's interface language.
- Development-only language preview selector with saved preferences and instant switching on the same article.

### 中文

- 插件界面支持英文、简体中文和繁体中文，包含开发检查器提示。
- 扩展名称和描述根据浏览器界面语言本地化。
- 开发版新增语言预览选择器，保存选择并在当前词条即时切换。

## [0.1.0] - 2026-12-04

### Added

- Linear-inspired reading layout for Wikipedia article pages using the Vector skin.
- Dark and light themes with a locally saved preference.
- Chapter navigation with the current section highlighted, plus Wikipedia search.
- Restyled article typography, infoboxes, tables, and collapsed navigation templates.
- Original-view switch for returning to Wikipedia's interface and tools.
- Development-only view switcher and visual content inspector.

### 中文

- 为 Wikipedia Vector 词条页提供简洁的现代阅读布局。
- 支持深色和浅色主题，并在本地保存主题选择。
- 提供词条目录、当前章节高亮和 Wikipedia 搜索。
- 调整正文排版、信息框、表格和折叠导航模板的样式。
- 可随时切回 Wikipedia 原版界面。
- 开发版提供原版/新版切换工具和页面内容检查器。
