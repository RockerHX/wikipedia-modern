# Wikipedia Modern

[简体中文](README.zh-CN.md)

A browser extension for a clean, Linear-inspired reading experience on Wikipedia.

[GitHub Releases](https://github.com/RockerHX/wikipedia-modern/releases) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Privacy](PRIVACY.md) · [Edge submission](docs/store/edge/README.md)

## Features

- Dark and light themes, with the preference saved locally.
- Article contents sidebar, active-section tracking, and Wikipedia search.
- Restyled typography, infoboxes, tables, and collapsed navigation templates.
- Themed infobox sections and legacy data tables, responsive image containers and galleries, and preserved maintenance status markers.
- Modern English and Chinese Wikipedia main pages, with themed cards and responsive columns.
- Switch back to Wikipedia's original view at any time.
- English, Simplified Chinese, and Traditional Chinese UI that follows the page language; other languages fall back to English.

## Install

Download and unzip a release. In Chrome, open `chrome://extensions`, enable Developer mode, and load
the extracted folder with **Load unpacked**. In Microsoft Edge, use `edge://extensions` and the same steps.
The Edge store submission is being prepared; there is no store listing link yet.

## Development

Requires Node.js 22 and pnpm 12.23.0. Chrome is required for browser tests.

```sh
pnpm install
pnpm build --mode development
pnpm typecheck
pnpm exec playwright test
```

Load `dist` as an unpacked extension. Development builds include the page switcher and visual inspector;
`pnpm build` creates a production build without them.
Use the development toolbar's language selector to preview English or either Chinese variant on the same article.
The selection persists across reloads; choose Auto to follow the page again.

The extension supports desktop Vector article pages and the main pages on English and Chinese Wikipedia
(`en.wikipedia.org` and `zh.wikipedia.org`, including Chinese language variants). Other main pages, editing,
discussion, search and category pages, and other skins keep their original layout. A narrow desktop browser
window is supported; the mobile Wikipedia skin is not included.

## Releases

Pull requests and pushes to `main` run the build, type check, and browser tests. Push a `v*` tag to run the
same checks and publish `wikipedia-modern.zip` as a GitHub Release asset.

## Preview

[Dark theme](docs/preview-dark.jpg) · [Light theme](docs/preview-light.jpg)
