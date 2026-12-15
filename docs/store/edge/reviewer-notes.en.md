# Notes for certification

Wikipedia Modern is a free, independent, open-source reading interface for Wikipedia desktop article pages and the English and Chinese main pages using the Vector skin. There is no login requirement, payment, account activation, or region-locked feature. The extension is not affiliated with the Wikimedia Foundation.

## Test steps

1. Install the submitted extension in Microsoft Edge and open https://en.wikipedia.org/wiki/Alan_Turing in a regular desktop tab. If Wikipedia uses a different skin for a signed-in account, sign out or select Vector.
2. Confirm the modern reading header, article contents sidebar, and dark reading layout appear. There is no extension popup; the interface is on the Wikipedia page.
3. Toggle the theme using the sun/moon control, then reload. The chosen theme should persist on the device.
4. Click a contents entry, scroll through the article, and follow a link to another article. The original article DOM and links are preserved. Loading feedback is a status animation, not a measured network download percentage; short loads can complete before it is noticeable.
5. Use the browser's Back button. The previous article should be usable, with no persistent skeleton overlay.
6. Select “Original view” to show Wikipedia's interface, then “Modern view” to restore the extension layout.
7. Visit https://zh.wikipedia.org/wiki/艾伦·图灵?variant=zh-cn and https://zh.wikipedia.org/wiki/艾伦·图灵?variant=zh-tw to check Simplified and Traditional Chinese controls. The extension follows page language and does not translate article text.
8. Open https://en.wikipedia.org/wiki/Main_Page and https://zh.wikipedia.org/wiki/Wikipedia:%E9%A6%96%E9%A1%B5. Both main pages should show modern cards, search, theme and original-view controls. Main pages have their own skeleton during loading, without an article contents sidebar or article breadcrumb. Verify theme persistence and original-view restoration on these pages as well.
9. Open an article's editing page or discussion page. These pages should keep Wikipedia's original interface. Other languages' main pages, other skins, and mobile Wikipedia are not included in the new main-page support.

## Privacy and build

The only declared API permission is storage, used for a local theme preference. Site matching is limited to Wikipedia /wiki/* and /zh-*/* URL patterns. There is no advertising, analytics, telemetry, remote extension code, or developer-operated backend. The production package excludes the development toolbar and inspector. Normal Wikipedia network requests are handled by the website.

Page loads depend on Wikipedia and the reviewer's network. If a document request is slow, please allow it to finish or retry another article; the extension cannot shorten server or connection delays.

Source and issue tracker: https://github.com/RockerHX/wikipedia-modern
