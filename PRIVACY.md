# Wikipedia Modern — Privacy Policy / 隐私政策 / 隱私政策

Effective date / 生效日期：2026-12-06

## English

Wikipedia Modern is an independent, open-source browser extension that changes the reading layout of supported Wikipedia article pages. It has no developer-operated backend, advertising, analytics, or telemetry.

### Page content and local processing

The extension reads and modifies the current Wikipedia page's DOM to format the article, build its contents sidebar, highlight the current section, and display loading transitions. It handles the article title, headings, page language, link destinations, and scroll position locally to provide these features. It does not send page content, URLs, search queries, reading history, or interaction records to the developer or third parties, and does not maintain a browsing-history database.

### Saved settings

The production extension saves the selected light or dark theme in `chrome.storage.local` on your device. It does not use `chrome.storage.sync`. Development builds additionally save a language-preview setting locally; the store build does not include that development interface. Use your browser's extension removal controls to uninstall the extension and remove its local settings.

### Wikipedia requests

Following an article link or submitting the extension's search field navigates your browser to Wikipedia. Wikipedia and its content providers handle those page, search, and media requests under their own policies, including the [Wikimedia Privacy Policy](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy). The extension does not proxy these requests through a developer server. Its loading indicator is a visual status cue, not a measurement of downloaded bytes.

### Permissions and sharing

The `storage` permission is used for local settings. Content scripts run on matching Wikipedia article URLs to provide the reading layout. The extension does not request access to all websites, browser history, or all browser tabs. The developer does not receive, sell, or share your browsing data. No remotely hosted extension code is downloaded or executed.

### Contact and changes

Questions can be raised at [GitHub Issues](https://github.com/RockerHX/wikipedia-modern/issues). Issues are public: do not include personal or sensitive information. Changes to these practices will be documented in this policy and the project's changelog. Wikipedia Modern is not affiliated with or endorsed by the Wikimedia Foundation.

## 简体中文

Wikipedia Modern 是独立开源的浏览器扩展，用于调整受支持的 Wikipedia 词条阅读界面。扩展没有开发者运营的后端，没有广告、分析统计或遥测上报。

### 页面内容与本地处理

扩展在当前页面读取和调整 DOM，用于正文排版、生成目录、章节高亮及加载过渡。词条标题、章节标题、页面语言、链接目标和滚动位置均在本地处理。扩展不会将页面内容、网址、搜索词、阅读历史或交互记录发送给开发者或第三方，也不会建立浏览历史数据库。

### 保存的设置

正式版仅通过设备上的 `chrome.storage.local` 保存明暗主题选择，不使用 `chrome.storage.sync`。开发构建还会在本地保存语言预览设置；商店正式版不包含该开发界面。可通过浏览器的扩展管理界面卸载扩展并移除本地设置。

### Wikipedia 网络请求

点击词条链接或提交扩展搜索框，会由浏览器正常访问 Wikipedia。页面、搜索和媒体请求由 Wikipedia 及其内容提供方按照各自政策处理，包括 [Wikimedia 隐私政策](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy)。扩展不通过开发者服务器代理这些请求。加载进度条是视觉状态反馈，不表示已下载字节的百分比。

### 权限与数据分享

`storage` 权限用于保存本地设置；内容脚本仅在匹配的 Wikipedia 词条网址运行，提供阅读界面。扩展不请求所有网站、浏览历史或全部标签页权限。开发者不会接收、出售或分享你的浏览数据，扩展不会下载执行远程托管代码。

### 联系与变更

可通过 [GitHub Issues](https://github.com/RockerHX/wikipedia-modern/issues)反馈问题。Issues 公开可见，请勿提交个人或敏感信息。数据处理方式如有变更，会更新本文与项目更新日志。本扩展与 Wikimedia Foundation 无隶属或认可关系。

## 繁體中文

Wikipedia Modern 是獨立開源的瀏覽器擴充功能，用於調整支援的 Wikipedia 條目閱讀介面。擴充功能沒有開發者營運的後端，沒有廣告、分析統計或遙測上傳。

### 頁面內容與本機處理

擴充功能在目前頁面讀取與調整 DOM，用於內文排版、建立目錄、章節醒目提示及載入過渡。條目標題、章節標題、頁面語言、連結目標和捲動位置均在本機處理。不會將頁面內容、網址、搜尋字詞、閱讀歷史或互動紀錄傳送給開發者或第三方，也不會建立瀏覽歷史資料庫。

### 儲存的設定

正式版僅透過裝置上的 `chrome.storage.local` 儲存明暗主題選擇，不使用 `chrome.storage.sync`。開發版本還會在本機儲存語言預覽設定；商店正式版不包含該開發介面。可透過瀏覽器的擴充功能管理介面解除安裝，並移除本機設定。

### Wikipedia 網路請求

點選條目連結或提交擴充功能的搜尋欄，會由瀏覽器正常存取 Wikipedia。頁面、搜尋和媒體請求由 Wikipedia 及其內容提供者按照各自政策處理，包括 [Wikimedia 隱私政策](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy)。擴充功能不透過開發者伺服器代理這些請求。載入進度條是視覺狀態回饋，不表示已下載位元組的百分比。

### 權限與資料分享

`storage` 權限用於儲存本機設定；內容指令碼僅在符合的 Wikipedia 條目網址執行，提供閱讀介面。不要求所有網站、瀏覽歷史或全部分頁權限。開發者不會接收、出售或分享你的瀏覽資料，擴充功能不會下載執行遠端託管程式碼。

### 聯絡與變更

可透過 [GitHub Issues](https://github.com/RockerHX/wikipedia-modern/issues)回報問題。Issues 公開可見，請勿提交個人或敏感資訊。資料處理方式如有變更，會更新本文與專案更新日誌。本擴充功能與 Wikimedia Foundation 無隸屬或認可關係。
