# Contributing

Thanks for helping improve Agent Bridge.

## Principles

- Keep the core flow local-only and approval-first.
- Do not add accounts, analytics, tracking, auto-send, or third-party requests to the core app.
- Preserve Arabic RTL and English support.
- Keep the interface usable on a phone.
- Treat secret detection as a warning aid, never as a safety guarantee.

## Development

```bash
npm install
npm test
npm run build
```

Please keep changes small and focused, and include tests for packet or secret-scanning behavior when practical.
