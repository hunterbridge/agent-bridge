import assert from 'node:assert/strict';
import test from 'node:test';
import { newPacket, packetToMarkdown, parsePacket } from '../src/packet.ts';
import { redactValue, scanText } from '../src/secrets.ts';

test('Arabic packet renders approval-first Markdown', () => {
  const packet = newPacket('ar');
  packet.source_assistant = 'Muse';
  packet.target_assistant = 'Instinct';
  packet.title = 'تسليم تجريبي';
  packet.goal = 'متابعة المهام';
  packet.request_or_next_action = 'راجع الخطوة التالية';
  packet.approval.reviewed_by_user = true;
  const markdown = packetToMarkdown(packet);
  assert.match(markdown, /# تسليم تجريبي/);
  assert.match(markdown, /راجعها المستخدم ووافق/);
  assert.match(markdown, /لا تطلب كلمات سر/);
});

test('packet JSON round-trips through schema validation', () => {
  const packet = newPacket('en');
  packet.title = 'Round trip';
  const parsed = parsePacket(JSON.parse(JSON.stringify(packet)));
  assert.equal(parsed.title, 'Round trip');
  assert.equal(parsed.schema_version, '0.1.0');
});

test('secret scanner catches Arabic assigned secrets and OTP context', () => {
  const findings = scanText('summary', 'كلمة السر: hunter2secret ورمز التحقق هو 123456');
  assert.deepEqual(findings.map((finding) => finding.type), ['assigned-secret', 'verification-code']);
  assert.equal(redactValue('token abc', 'abc', 'assigned-secret'), 'token [REDACTED:assigned-secret]');
});

test('secret scanner ignores ordinary dates and example values', () => {
  const findings = scanText('summary', 'Meeting on 2026-12-24. api_key=example-value');
  assert.equal(findings.length, 0);
});

test('secret scanner catches test-looking passwords but not redactions', () => {
  assert.equal(scanText('summary', 'كلمة السر: test12345').length, 1);
  assert.equal(scanText('summary', 'كلمة السر: [REDACTED:assigned-secret]').length, 0);
});
