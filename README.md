# Wikipedia Modern

A Manifest V3 Chrome extension with a Linear-inspired Wikipedia reading layout.

## First version

- Dark and light themes, with the preference saved locally by the extension.
- Fixed search bar and chapter navigation with the current section highlighted.
- Restyled typography, infoboxes and tables; the article DOM and citation links remain intact.
- “Original view” restores Wikipedia's interface for editing, language settings and other tools.
- Development builds add a page-level switcher and content inspector for checking hidden article elements.

Currently targets desktop Vector article views, including Chinese language variants.
Other skins, the main page and editing pages keep their original appearance.

## Development

Requires Node.js 20.19+ or 22.12+ and pnpm 12.23.0.

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm build --mode development
pnpm exec playwright test
```

Load the generated `dist` directory from `chrome://extensions` with Developer mode enabled.

For the on-page development controls, build with `pnpm build --mode development`. A regular
`pnpm build` creates the user-facing extension without the development controls.
The inspector compares visible article content and structure, reports hidden original controls
separately, and can locate unexpected hidden elements.

After source changes, rebuild with `pnpm build --mode development`, then reload the extension and the Wikipedia tab.
After manifest changes, reload the extension before refreshing the article.

Browser tests use an installed Google Chrome and a local Wikipedia-shaped fixture. They substitute
the storage API and check navigation, theme persistence, restoration and narrow layouts without network access.
They do not verify Chrome's extension installation itself.
The development-mode matrix covers Chinese and English biographies, math and wide-table articles across
1440px, 900px and 390px viewports in both themes.

## GitHub CI

Pull requests and pushes to `main` run the development build, type check, and browser tests. Each run also
uploads a production `wikipedia-modern.zip` artifact, available from the Actions run for 30 days.

## Preview

[Dark theme](docs/preview-dark.jpg) · [Light theme](docs/preview-light.jpg)

Screenshots show the Chinese Wikipedia [Alan Turing article](https://zh.wikipedia.org/wiki/阿兰·图灵).
Article text is provided under Wikipedia's CC BY-SA license; image credits are available on the linked article.
