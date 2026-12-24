# Agent Bridge

**تسليم بموافقتك — Handoff, approved.**

Approval-first, local-only handoff packets between AI assistants. Arabic RTL and English.

**Live demo:** https://hunterbridge.github.io/agent-bridge/

Agent Bridge helps you move context and tasks between assistants — including closed personal assistants with no API — without sharing passwords, signing in for you, or auto-sending anything.

> لا تعطِ مساعد ذكاء اصطناعي كلمة سر مساعد آخر. انقل حزمة منظمة تراجعها وتوافق عليها بنفسك.

## Why

AI assistants often cannot talk to each other directly. The unsafe shortcut is sharing a login. Agent Bridge uses a safer ritual:

1. Summarize only what the next assistant needs.
2. Review local secret warnings.
3. Preview the exact packet.
4. Approve it yourself.
5. Copy, share, or download it and paste it into the receiving assistant.

## Features

- Arabic RTL and English interface, mobile-first.
- Personal assistant, project, and coding templates.
- Goal, summary, decisions, failures, open questions, blockers, constraints, preferences, commitments, facts, references, and do-not-share fields.
- Local Arabic/English secret warnings with redact-or-keep choices.
- Explicit approval gate before copy, share, or download.
- Markdown and JSON export, JSON import, device sharing, and a POST share target.
- Installable PWA with offline app shell after first load.
- No account, backend, analytics, tracking, third-party requests, default persistence, or auto-send.

JSON is the versioned canonical format. Markdown is generated from JSON for pasting into any assistant. Arbitrary Markdown import is intentionally not supported in v1.

## Run locally

```bash
npm install
npm run dev
```

Build and preview the production version:

```bash
npm run build
npm run preview
```

Run tests:

```bash
npm test
```

## Privacy and safety

- Processing happens in your browser.
- Packets live in memory unless you export them.
- References are inert text and are never fetched automatically.
- Secret scanning is a best-effort warning aid, not proof that a packet is safe.
- Agent Bridge is not an official integration with Muse, Instinct, or any other assistant provider.

See [SECURITY.md](SECURITY.md) for the threat model and reporting guidance.

## Stack

Vanilla TypeScript, Vite, vite-plugin-pwa, and Valibot.

## Status

MVP 0.1.0. Feedback and small, focused contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
