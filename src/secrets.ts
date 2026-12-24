export interface SecretFinding {
  id: string;
  field: string;
  type: string;
  match: string;
  masked: string;
  index: number;
}

interface Rule {
  type: string;
  pattern: RegExp;
  group?: number;
}

const rules: Rule[] = [
  { type: 'private-key', pattern: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g },
  { type: 'jwt', pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g },
  { type: 'github-token', pattern: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { type: 'openai-style-key', pattern: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g },
  { type: 'stripe-key', pattern: /\b[rs]k_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  { type: 'slack-token', pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { type: 'aws-access-key', pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { type: 'bearer-token', pattern: /\bBearer\s+([A-Za-z0-9._~+/=-]{16,})/gi, group: 1 },
  { type: 'basic-auth-url', pattern: /\bhttps?:\/\/[^\s/:@]+:([^\s/@]+)@[^\s]+/gi, group: 1 },
  {
    type: 'assigned-secret',
    pattern: /(?:password|passwd|pwd|api[_-]?key|secret|token|كلمة\s*السر|كلمة\s*المرور|مفتاح\s*API|الرمز\s*السري)\s*[:=]\s*["']?([^\s"']{4,})/gi,
    group: 1,
  },
  {
    type: 'verification-code',
    pattern: /(?:otp|verification code|security code|one[- ]time code|رمز التحقق|كود التحقق|رمز الدخول|كود الدخول)[^\d]{0,24}(\d{4,8})\b/gi,
    group: 1,
  },
];

function mask(value: string): string {
  if (value.length <= 8) return '••••';
  return `${value.slice(0, 3)}••••${value.slice(-2)}`;
}

export function scanText(field: string, value: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  const seen = new Set<string>();

  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    for (const match of value.matchAll(rule.pattern)) {
      const secret = rule.group ? match[rule.group] : match[0];
      if (!secret || /^(?:example(?:[_-].*)?|sample(?:[_-].*)?|\[?redacted(?::[^\]]+)?\]?|placeholder|your[_-].*)$/i.test(secret)) continue;
      const index = (match.index ?? 0) + (rule.group ? match[0].indexOf(secret) : 0);
      const key = `${field}:${index}:${secret}`;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({
        id: key,
        field,
        type: rule.type,
        match: secret,
        masked: mask(secret),
        index,
      });
    }
  }

  return findings.sort((a, b) => a.index - b.index);
}

export function scanFields(fields: Record<string, string>): SecretFinding[] {
  return Object.entries(fields).flatMap(([field, value]) => scanText(field, value));
}

export function redactValue(value: string, secret: string, type: string): string {
  return value.split(secret).join(`[REDACTED:${type}]`);
}
