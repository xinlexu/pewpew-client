# CONTRIBUTING — i18n

The client speaks Simplified Chinese and English. The React frontend and the Tauri backend keep separate copy.

## Frontend

- `src/locales/zh.json` and `src/locales/en.json` hold all window text. Keep the same keys in both.
- Both files are bundled, so there is nothing to generate: TypeScript reads the keys from `en.json` and rejects unknown keys in `t('...')`.
- Placeholders are written as `{{name}}`.
- Copy must not mention other brands outside the About dialog.

## Backend

Tray menu, notifications and system dialogs use `rust-i18n` with one YAML file per language in `crates/clash-verge-i18n/locales/`. Keep the key set identical across files; missing keys fall back to `zh`.

## Checking

```
pnpm typecheck
pnpm lint
node tests/ui/run-home.mjs
```

Look at both languages in the window: longer English text can wrap where Chinese does not.
