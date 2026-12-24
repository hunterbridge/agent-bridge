# Security

Agent Bridge is local-first by design.

## Threat model

Agent Bridge protects against accidental oversharing when moving context between AI assistants. It does not protect a compromised device or browser, and its secret scanner cannot prove that a packet contains no sensitive information.

## Design choices

- No accounts, backend, analytics, tracking, or third-party requests.
- No default persistence of packet contents.
- No automatic sending.
- Explicit user review and approval before copy, share, or download.
- Best-effort local warnings for likely passwords, tokens, private keys, and verification codes.
- References are inert text and are never fetched automatically.
- JSON import is schema-validated and size-limited.

## Reporting

Please open a GitHub issue for security concerns that do not contain secrets or private data. Do not paste real passwords, tokens, verification codes, or private packets into an issue.
