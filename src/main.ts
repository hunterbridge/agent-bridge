import './style.css';
import { joinLines, newPacket, packetToMarkdown, parsePacket, splitLines, type HandoffPacket, type PacketLanguage } from './packet';
import { redactValue, scanFields, type SecretFinding } from './secrets';

type FieldKey =
  | 'source' | 'target' | 'title' | 'goal' | 'summary' | 'next'
  | 'done' | 'decisions' | 'failed' | 'questions' | 'blockers'
  | 'constraints' | 'preferences' | 'commitments' | 'doNotShare'
  | 'facts' | 'references' | 'recipient';

type Fields = Record<FieldKey, string>;

const copy = {
  ar: {
    tagline: 'انقل السياق والمهام بين مساعدين ذكاء اصطناعي بحزمة منظمة تراجعها وتوافق عليها بنفسك. لا كلمة سر، لا تسجيل دخول مكانك، ولا إرسال تلقائي.',
    heroTitle: 'تسليم بموافقتك',
    yourPacket: 'حزمتك',
    badges: ['يعمل محلياً', 'بلا حساب', 'بلا خادم', 'عربي RTL + English'],
    build: 'ابنِ حزمة التسليم',
    buildHint: 'اكتب سطراً واحداً في كل بند داخل الحقول القائمة. لا تلصق محادثة كاملة؛ لخّص فقط ما يحتاجه المساعد التالي.',
    templates: [
      ['مساعد شخصي', 'تفضيلات والتزامات ومهام مفتوحة'],
      ['مشروع', 'هدف وقرارات وعوائق وخطوة تالية'],
      ['برمجة', 'حالة العمل وما فشل والمراجع'],
    ],
    preview: 'المعاينة والموافقة',
    previewHint: 'هذا هو النص الذي سيغادر جهازك عند النسخ أو المشاركة. راجعه كاملاً أولاً.',
    labels: {
      source: 'من مساعد', target: 'إلى مساعد', title: 'عنوان الحزمة', goal: 'الهدف', summary: 'الملخص',
      next: 'المطلوب / الخطوة التالية', done: 'ما تم', decisions: 'القرارات', failed: 'ما لم ينجح',
      questions: 'أسئلة مفتوحة', blockers: 'العوائق', constraints: 'القيود', preferences: 'التفضيلات',
      commitments: 'الالتزامات', doNotShare: 'لا تشارك', facts: 'حقائق مهمة', references: 'مراجع',
      recipient: 'تعليمات للمساعد المستقبل',
    } as Record<FieldKey, string>,
    placeholders: {
      source: 'مثال: Muse', target: 'مثال: Instinct', title: 'تسليم متابعة المشروع',
      goal: 'ما النتيجة المطلوبة؟', summary: 'أهم سياق يحتاجه المساعد التالي…',
      next: 'ما أول إجراء مطلوب؟', done: 'بند في كل سطر', decisions: 'قرار — سببه',
      failed: 'محاولة لم تنجح ولماذا', questions: 'سؤال يحتاج إجابة', blockers: 'ما الذي يوقف التقدم؟',
      constraints: 'حدود لا يجب تجاوزها', preferences: 'طريقة العمل أو التواصل المفضلة',
      commitments: 'وعد أو موعد أو متابعة', doNotShare: 'معلومات يجب ألا تنتقل أو تُعاد مشاركتها',
      facts: 'حقيقة قصيرة في كل سطر', references: 'رابط أو ملف أو مصدر — لن يتم جلبه تلقائياً',
      recipient: 'كيف يستخدم المساعد المستقبل هذه الحزمة؟',
    } as Record<FieldKey, string>,
    sensitivity: 'حساسية الحزمة',
    sensitivityOptions: { 'public-safe': 'آمنة للنشر', internal: 'داخلية', restricted: 'مقيدة' },
    noSecrets: 'لم يجد الفحص المحلي أسراراً واضحة. هذا تنبيه بأفضل جهد، وليس إثباتاً أن الحزمة آمنة.',
    secretsFound: 'وجد الفحص عناصر قد تكون أسراراً. أخفها أو راجعها واختر الإبقاء بوعي قبل الموافقة.',
    redact: 'إخفاء',
    keep: 'راجعتها، أبقها',
    kept: 'تمت مراجعتها',
    approval: 'راجعت المعاينة كاملة وأوافق على نسخ أو مشاركة هذه الحزمة بنفسي.',
    copyMd: 'نسخ Markdown',
    share: 'مشاركة',
    copyJson: 'نسخ JSON',
    downloadMd: 'تنزيل .md',
    downloadJson: 'تنزيل .json',
    importJson: 'استيراد JSON',
    clear: 'مسح الحزمة',
    copied: 'تم النسخ. الصق الحزمة بنفسك في المساعد المستقبل وراجعها قبل الإرسال.',
    shared: 'فتحنا قائمة المشاركة. لن يتم إرسال أي شيء حتى تختار وتؤكد بنفسك.',
    downloaded: 'تم تنزيل الملف محلياً.',
    imported: 'تم استيراد الحزمة. راجعها ووافق عليها من جديد قبل المشاركة.',
    importError: 'تعذر استيراد الملف. تأكد أنه JSON صالح من Agent Bridge وبحجم معقول.',
    cleared: 'تم مسح الحزمة من الذاكرة.',
    footer: 'Agent Bridge MVP — المعالجة داخل متصفحك، بلا حساب أو تتبع أو حفظ افتراضي. فحص الأسرار مساعد تحذيري وليس ضماناً.',
  },
  en: {
    tagline: 'Move context and tasks between AI assistants in a structured packet you review and approve yourself. No passwords, no signing in for you, and no auto-send.',
    heroTitle: 'Handoff, approved',
    yourPacket: 'Your packet',
    badges: ['Local-only', 'No account', 'No server', 'Arabic RTL + English'],
    build: 'Build a handoff packet',
    buildHint: 'Use one line per item in list fields. Do not paste a full transcript; summarize only what the next assistant needs.',
    templates: [
      ['Personal assistant', 'Preferences, commitments, open loops'],
      ['Project', 'Goal, decisions, blockers, next step'],
      ['Coding', 'Work state, failures, references'],
    ],
    preview: 'Preview and approval',
    previewHint: 'This is the exact text that will leave your device when you copy or share it. Review it fully first.',
    labels: {
      source: 'From assistant', target: 'To assistant', title: 'Packet title', goal: 'Goal', summary: 'Summary',
      next: 'Request / next action', done: 'Done', decisions: 'Decisions', failed: 'What failed',
      questions: 'Open questions', blockers: 'Blockers', constraints: 'Constraints', preferences: 'Preferences',
      commitments: 'Commitments', doNotShare: 'Do not share', facts: 'Important facts', references: 'References',
      recipient: 'Instructions for receiving assistant',
    } as Record<FieldKey, string>,
    placeholders: {
      source: 'e.g. Muse', target: 'e.g. Instinct', title: 'Project follow-up handoff',
      goal: 'What outcome is needed?', summary: 'The key context the next assistant needs…',
      next: 'What is the first action?', done: 'One item per line', decisions: 'Decision — rationale',
      failed: 'Attempt that failed and why', questions: 'Question needing an answer', blockers: 'What is stopping progress?',
      constraints: 'Boundaries not to cross', preferences: 'Preferred working or communication style',
      commitments: 'Promise, deadline, or follow-up', doNotShare: 'Information that must not move or be reshared',
      facts: 'One short fact per line', references: 'Link, file, or source — never fetched automatically',
      recipient: 'How should the receiving assistant use this packet?',
    } as Record<FieldKey, string>,
    sensitivity: 'Packet sensitivity',
    sensitivityOptions: { 'public-safe': 'Public-safe', internal: 'Internal', restricted: 'Restricted' },
    noSecrets: 'The local scan found no obvious secrets. This is a best-effort warning, not proof that the packet is safe.',
    secretsFound: 'The scan found possible secrets. Redact them, or review and consciously keep each one before approving.',
    redact: 'Redact',
    keep: 'Reviewed, keep',
    kept: 'Reviewed',
    approval: 'I reviewed the full preview and approve copying or sharing this packet myself.',
    copyMd: 'Copy Markdown',
    share: 'Share',
    copyJson: 'Copy JSON',
    downloadMd: 'Download .md',
    downloadJson: 'Download .json',
    importJson: 'Import JSON',
    clear: 'Clear packet',
    copied: 'Copied. Paste it into the receiving assistant yourself and review before sending.',
    shared: 'Share sheet opened. Nothing is sent until you choose and confirm.',
    downloaded: 'File downloaded locally.',
    imported: 'Packet imported. Review and approve it again before sharing.',
    importError: 'Could not import that file. Make sure it is valid Agent Bridge JSON of a reasonable size.',
    cleared: 'Packet cleared from memory.',
    footer: 'Agent Bridge MVP — processing stays in your browser, with no account, tracking, or default persistence. Secret scanning is a warning aid, not a guarantee.',
  },
} as const;

let language: PacketLanguage = 'ar';
let packet = newPacket(language);
let fields: Fields = emptyFields(language);
let approved = false;
let keptFindings = new Set<string>();
let toast = '';

function emptyFields(lang: PacketLanguage): Fields {
  return {
    source: '', target: '', title: '', goal: '', summary: '', next: '', done: '', decisions: '',
    failed: '', questions: '', blockers: '', constraints: '', preferences: '', commitments: '',
    doNotShare: '', facts: '', references: '',
    recipient: newPacket(lang).recipient_instructions,
  };
}

function templateFields(kind: number): Fields {
  if (language === 'ar') {
    if (kind === 0) return { ...emptyFields('ar'), source: 'Muse', target: 'Instinct', title: 'تسليم متابعة شخصية', goal: 'متابعة المهام المفتوحة من غير إعادة شرح السياق', summary: 'هذه حزمة مثال خيالية لتوضيح الشكل.', next: 'راجع المهام المفتوحة واسألني عن الأولوية', preferences: 'ردود قصيرة ومباشرة بالعربية', commitments: 'متابعة أسبوعية يوم الأحد', doNotShare: 'كلمات السر وأكواد التحقق والبيانات المالية' };
    if (kind === 1) return { ...emptyFields('ar'), title: 'تسليم مشروع', goal: 'إطلاق نسخة أولى قابلة للاختبار', summary: 'اتفقنا على منتج محلي بسيط قبل أي خادم.', next: 'بناء النموذج الأول واختباره مع مستخدم واحد', decisions: 'لا حسابات في النسخة الأولى — لتقليل المخاطر والتكلفة', blockers: 'طريقة قبض الرعايات لم تُحسم بعد', constraints: 'لا إرسال تلقائي ولا مشاركة بيانات دخول' };
    return { ...emptyFields('ar'), title: 'تسليم مهمة برمجية', goal: 'إكمال ميزة التصدير', summary: 'الواجهة تعمل محلياً وتصدر Markdown وJSON.', next: 'تشغيل الاختبارات وإصلاح أي فشل', failed: 'استيراد Markdown كان هشاً — استبدلناه باستيراد JSON فقط', references: 'README وملف Schema داخل المستودع' };
  }
  if (kind === 0) return { ...emptyFields('en'), source: 'Muse', target: 'Instinct', title: 'Personal follow-up handoff', goal: 'Continue open tasks without re-explaining context', summary: 'This is a fictional example packet.', next: 'Review open tasks and ask me for the priority', preferences: 'Short, direct replies', commitments: 'Weekly follow-up on Sunday', doNotShare: 'Passwords, verification codes, and financial details' };
  if (kind === 1) return { ...emptyFields('en'), title: 'Project handoff', goal: 'Launch a testable first version', summary: 'We chose a simple local product before any server.', next: 'Build the MVP and test it with one user', decisions: 'No accounts in v1 — lower risk and cost', blockers: 'Sponsorship payout route is not settled yet', constraints: 'No auto-send and no shared logins' };
  return { ...emptyFields('en'), title: 'Coding handoff', goal: 'Finish the export feature', summary: 'The UI runs locally and exports Markdown and JSON.', next: 'Run tests and fix failures', failed: 'Markdown import was fragile — replaced with JSON-only import', references: 'README and schema file in the repository' };
}

function syncPacket(): HandoffPacket {
  packet = {
    ...packet,
    language,
    source_assistant: fields.source.trim(),
    target_assistant: fields.target.trim(),
    title: fields.title.trim(),
    goal: fields.goal.trim(),
    summary: fields.summary.trim(),
    request_or_next_action: fields.next.trim(),
    done: splitLines(fields.done),
    decisions: splitLines(fields.decisions),
    what_failed: splitLines(fields.failed),
    open_questions: splitLines(fields.questions),
    blockers: splitLines(fields.blockers),
    constraints: splitLines(fields.constraints),
    preferences: splitLines(fields.preferences),
    commitments: splitLines(fields.commitments),
    do_not_share: splitLines(fields.doNotShare),
    facts: splitLines(fields.facts),
    references: splitLines(fields.references),
    recipient_instructions: fields.recipient.trim(),
    status: approved ? 'approved' : 'draft',
    approval: {
      ...packet.approval,
      reviewed_by_user: approved,
      reviewed_at: approved ? packet.approval.reviewed_at ?? new Date().toISOString() : undefined,
    },
  };
  return packet;
}

function findings(): SecretFinding[] {
  return scanFields(fields);
}

function unresolvedFindings(): SecretFinding[] {
  return findings().filter((finding) => !keptFindings.has(finding.id));
}

function canExport(): boolean {
  return approved && unresolvedFindings().length === 0;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
}

function fieldHtml(key: FieldKey, full = false, rows = 3): string {
  const t = copy[language];
  const single = ['source', 'target', 'title'].includes(key);
  const control = single
    ? `<input id="field-${key}" data-field="${key}" dir="auto" value="${escapeHtml(fields[key])}" placeholder="${escapeHtml(t.placeholders[key])}" />`
    : `<textarea id="field-${key}" data-field="${key}" dir="auto" rows="${rows}" placeholder="${escapeHtml(t.placeholders[key])}">${escapeHtml(fields[key])}</textarea>`;
  return `<div class="field ${full ? 'full' : ''}"><label for="field-${key}">${t.labels[key]}</label>${control}</div>`;
}

function render(): void {
  const t = copy[language];
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  const currentFindings = findings();
  const unresolved = unresolvedFindings();
  const markdown = packetToMarkdown(syncPacket());
  const filledCount = Object.values(fields).filter((value) => value.trim()).length;

  document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
    <main class="shell">
      <header class="topbar">
        <a class="brand" href="#" aria-label="Agent Bridge">
          <img class="logo" src="./icon.svg" alt="" />
          <span>Agent Bridge</span>
        </a>
        <div class="top-actions">
          <div class="lang-toggle" aria-label="Language">
            <button type="button" data-lang="ar" class="${language === 'ar' ? 'active' : ''}">العربية</button>
            <button type="button" data-lang="en" class="${language === 'en' ? 'active' : ''}">English</button>
          </div>
          <a class="packet-button" href="#preview"><span>${t.yourPacket}</span><strong>${filledCount}</strong></a>
        </div>
      </header>

      <section class="hero">
        <div>
          <h1>${t.heroTitle}</h1>
          <p class="tagline">${t.tagline}</p>
        </div>
        <div class="badges">${t.badges.map((badge) => `<span class="badge">${badge}</span>`).join('')}</div>
      </section>

      <section class="grid">
        <div class="card">
          <h2>${t.build}</h2>
          <p class="hint">${t.buildHint}</p>
          <div class="templates">
            ${t.templates.map((template, index) => `<button type="button" class="template" data-template="${index}"><strong>${template[0]}</strong><span>${template[1]}</span></button>`).join('')}
          </div>
          <div class="fields">
            ${fieldHtml('source')}${fieldHtml('target')}${fieldHtml('title', true)}
            ${fieldHtml('goal', true, 2)}${fieldHtml('summary', true, 4)}${fieldHtml('next', true, 2)}
            ${fieldHtml('done')}${fieldHtml('decisions')}${fieldHtml('failed')}${fieldHtml('questions')}
            ${fieldHtml('blockers')}${fieldHtml('constraints')}${fieldHtml('preferences')}${fieldHtml('commitments')}
            ${fieldHtml('doNotShare', true)}${fieldHtml('facts')}${fieldHtml('references')}
            ${fieldHtml('recipient', true, 3)}
            <div class="field full">
              <label for="sensitivity">${t.sensitivity}</label>
              <select id="sensitivity">
                ${Object.entries(t.sensitivityOptions).map(([value, label]) => `<option value="${value}" ${packet.sensitivity === value ? 'selected' : ''}>${label}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <aside class="card preview-card" id="preview">
          <h2>${t.preview}</h2>
          <p class="hint">${t.previewHint}</p>
          <div class="status ${unresolved.length ? 'danger' : 'ok'}">${unresolved.length ? '⚠️' : '✅'} <span>${unresolved.length ? t.secretsFound : t.noSecrets}</span></div>
          <div class="findings">
            ${currentFindings.map((finding) => `
              <div class="finding">
                <div><strong>${escapeHtml(finding.type)}</strong> <code>${escapeHtml(finding.masked)}</code><small>${escapeHtml(t.labels[finding.field as FieldKey] ?? finding.field)}</small></div>
                <div>
                  <button type="button" class="btn small danger-outline" data-redact="${escapeHtml(finding.id)}">${t.redact}</button>
                  <button type="button" class="btn small" data-keep="${escapeHtml(finding.id)}" ${keptFindings.has(finding.id) ? 'disabled' : ''}>${keptFindings.has(finding.id) ? t.kept : t.keep}</button>
                </div>
              </div>`).join('')}
          </div>
          <pre dir="auto">${escapeHtml(markdown)}</pre>
          <label class="approval">
            <input id="approval" type="checkbox" ${approved ? 'checked' : ''} ${unresolved.length ? 'disabled' : ''} />
            <span>${t.approval}</span>
          </label>
          <div class="actions">
            <button type="button" class="btn primary" id="copy-md" ${canExport() ? '' : 'disabled'}>${t.copyMd}</button>
            <button type="button" class="btn gold" id="share" ${canExport() ? '' : 'disabled'}>${t.share}</button>
            <button type="button" class="btn" id="copy-json" ${canExport() ? '' : 'disabled'}>${t.copyJson}</button>
            <button type="button" class="btn" id="download-md" ${canExport() ? '' : 'disabled'}>${t.downloadMd}</button>
            <button type="button" class="btn" id="download-json" ${canExport() ? '' : 'disabled'}>${t.downloadJson}</button>
            <button type="button" class="btn danger-outline" id="clear">${t.clear}</button>
          </div>
          <div class="import-row">
            <label class="btn" for="import-file">${t.importJson}</label>
            <input class="hidden" id="import-file" type="file" accept="application/json,.json" />
          </div>
          <div class="toast" role="status" aria-live="polite">${escapeHtml(toast)}</div>
        </aside>
      </section>
      <footer class="footer">${t.footer}</footer>
    </main>`;

  bindEvents();
}

function resetApproval(): void {
  approved = false;
  packet.approval.reviewed_at = undefined;
}

function bindEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.lang as PacketLanguage;
      if (next === language) return;
      const oldRecipient = newPacket(language).recipient_instructions;
      language = next;
      if (fields.recipient === oldRecipient) fields.recipient = newPacket(language).recipient_instructions;
      resetApproval();
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-template]').forEach((button) => {
    button.addEventListener('click', () => {
      fields = templateFields(Number(button.dataset.template));
      keptFindings.clear();
      resetApproval();
      toast = '';
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-field]').forEach((control) => {
    control.addEventListener('input', () => {
      const key = control.dataset.field as FieldKey;
      fields[key] = control.value;
      keptFindings = new Set([...keptFindings].filter((id) => findings().some((finding) => finding.id === id)));
      resetApproval();
      const start = control.selectionStart;
      render();
      const nextControl = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#field-${key}`);
      nextControl?.focus();
      if (start !== null) nextControl?.setSelectionRange(start, start);
    });
  });

  document.querySelector<HTMLSelectElement>('#sensitivity')?.addEventListener('change', (event) => {
    packet.sensitivity = (event.target as HTMLSelectElement).value as HandoffPacket['sensitivity'];
    resetApproval();
    render();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-redact]').forEach((button) => {
    button.addEventListener('click', () => {
      const finding = findings().find((item) => item.id === button.dataset.redact);
      if (!finding) return;
      const key = finding.field as FieldKey;
      fields[key] = redactValue(fields[key], finding.match, finding.type);
      packet.approval.redactions_applied = [...new Set([...packet.approval.redactions_applied, finding.type])];
      keptFindings.delete(finding.id);
      resetApproval();
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-keep]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.keep) keptFindings.add(button.dataset.keep);
      resetApproval();
      render();
    });
  });

  document.querySelector<HTMLInputElement>('#approval')?.addEventListener('change', (event) => {
    approved = (event.target as HTMLInputElement).checked;
    packet.approval.reviewed_at = approved ? new Date().toISOString() : undefined;
    render();
  });

  document.querySelector('#copy-md')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(packetToMarkdown(syncPacket()));
    toast = copy[language].copied;
    render();
  });

  document.querySelector('#copy-json')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(JSON.stringify(syncPacket(), null, 2));
    toast = copy[language].copied;
    render();
  });

  document.querySelector('#share')?.addEventListener('click', async () => {
    const text = packetToMarkdown(syncPacket());
    if (navigator.share) {
      await navigator.share({ title: fields.title || 'Agent Bridge', text });
      toast = copy[language].shared;
    } else {
      await navigator.clipboard.writeText(text);
      toast = copy[language].copied;
    }
    render();
  });

  document.querySelector('#download-md')?.addEventListener('click', () => download('agent-bridge-packet.md', packetToMarkdown(syncPacket()), 'text/markdown'));
  document.querySelector('#download-json')?.addEventListener('click', () => download('agent-bridge-packet.json', JSON.stringify(syncPacket(), null, 2), 'application/json'));

  document.querySelector('#clear')?.addEventListener('click', () => {
    packet = newPacket(language);
    fields = emptyFields(language);
    keptFindings.clear();
    resetApproval();
    toast = copy[language].cleared;
    render();
  });

  document.querySelector<HTMLInputElement>('#import-file')?.addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error('File too large');
      const imported = parsePacket(JSON.parse(await file.text()));
      packet = imported;
      language = imported.language;
      fields = {
        source: imported.source_assistant,
        target: imported.target_assistant,
        title: imported.title,
        goal: imported.goal,
        summary: imported.summary,
        next: imported.request_or_next_action,
        done: joinLines(imported.done),
        decisions: joinLines(imported.decisions),
        failed: joinLines(imported.what_failed),
        questions: joinLines(imported.open_questions),
        blockers: joinLines(imported.blockers),
        constraints: joinLines(imported.constraints),
        preferences: joinLines(imported.preferences),
        commitments: joinLines(imported.commitments),
        doNotShare: joinLines(imported.do_not_share),
        facts: joinLines(imported.facts),
        references: joinLines(imported.references),
        recipient: imported.recipient_instructions,
      };
      keptFindings.clear();
      resetApproval();
      toast = copy[language].imported;
    } catch {
      toast = copy[language].importError;
    }
    render();
  });
}

function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
  toast = copy[language].downloaded;
  render();
}

async function loadSharedPayload(): Promise<void> {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open('agent-bridge-share');
    const response = await cache.match('/shared-payload');
    if (!response) return;
    const payload = await response.json() as { title?: string; text?: string; url?: string };
    await cache.delete('/shared-payload');
    fields.title = payload.title ?? fields.title;
    fields.summary = [payload.text, payload.url].filter(Boolean).join('\n');
    resetApproval();
  } catch {
    // Sharing is optional; paste/import remain available.
  }
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

void loadSharedPayload().then(render);
