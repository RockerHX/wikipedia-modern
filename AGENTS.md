# Project Guide

## Architecture

- This is a Manifest V3 Chrome extension. `public/manifest.json` and `public/styles.css` are copied into `dist`; Vite bundles `src/content.ts` into the content script.
- Keep `src/content.ts` as the small entry point that validates the page and composes features.
- Put extension-owned header, contents navigation, buttons, and localization in `src/ui.ts`.
- Put theme persistence and original/modern view transitions in `src/theme.ts`.
- Keep page metrics, warnings, and the development-only inspector in `src/inspector.ts`.
- Dependency direction is entry point -> feature modules. Feature modules may share UI primitives, but must not import the entry point.
- Preserve Wikipedia's article DOM and behavior. Apply presentation changes through extension-owned CSS; do not replace article content.
- Development controls are gated by `__WIKIPEDIA_MODERN_DEV__` and must not appear in production builds.

## Validation

Run these before committing changes that affect the extension:

```sh
pnpm build --mode development
pnpm typecheck
pnpm exec playwright test
pnpm build
```

Browser tests use local Wikipedia-shaped fixtures. Use a real Wikipedia page for additional visual checks when changing layout or styles.

## Commits

- Use Conventional Commit headers: `<type>(<scope>): <imperative summary>`.
- Common types: `feat`, `fix`, `refactor`, `test`, `docs`, `ci`, and `chore`.
- Keep the summary specific. Add a short body explaining the reason and behavior, followed by a `Tests:` line for relevant checks.
- Do not rewrite commits already pushed to GitHub.

Example:

```text
refactor(content): split page features into focused modules

Keep the content script as the composition root.
Move layout, theme transitions, and visual inspection into focused modules.

Tests: pnpm exec playwright test
```
