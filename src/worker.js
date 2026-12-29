/*
 * OpenCard Support — support.opencard.uk
 * Cloudflare Workers + Workers KV + Resend.
 *
 * Customer support portal that runs completely outside the opencard home server:
 *   - Help Center / FAQ (served from static assets injected into ASSETS below)
 *   - Ticket submission, lookup and reply threads (stored in Workers KV)
 *   - Email notifications through Resend (support@opencard.uk; admin alerts to chinajaemyeong@gmail.com and cloud@opencard.uk)
 *   - /admin console (protected by SUPPORT_ADMIN_TOKEN)
 *
 * Build step (scripts/build.py) injects the static files into `ASSETS` below.
 */

/*__ASSETS__*/

const SITE_URL = "https://support.opencard.uk";
const EMAIL_FROM = "OpenCard Support <support@opencard.uk>";
// Every new-ticket and account-recovery admin alert is delivered to these addresses.
const ADMIN_EMAILS = ["chinajaemyeong@gmail.com", "cloud@opencard.uk"];
const REPLY_TO = "cloud@opencard.uk";
const STATUS_URL = "https://status.opencard.uk";
const KST_OFFSET = 9 * 3600 * 1000;
const TICKET_PREFIX = "ticket:";
const MAX_SUBJECT = 160;
const MAX_MESSAGE = 5000;
const MAX_NAME = 80;
const MAX_TICKETS_PER_HOUR = 10;
const TICKET_RE = /^OC-\d{6}-[0-9A-F]{4}$/;

const CATEGORIES = [
  { id: "account", name: "OpenCard One · 계정/보안", nameEn: "OpenCard One · Account & Security" },
  { id: "account-recovery", name: "계정 복구 · 본인 확인", nameEn: "Account Recovery · Verification" },
  { id: "appeal", name: "계정 정지 항소 · 이의신청", nameEn: "Account Suspension Appeal" },
  { id: "cloud", name: "OpenCard Cloud · 컨테이너/SSH", nameEn: "OpenCard Cloud · Containers & SSH" },
  { id: "ai", name: "OpenCard AI · AI Studio", nameEn: "OpenCard AI · AI Studio" },
  { id: "api", name: "OpenCard API · 요금제", nameEn: "OpenCard API · Pricing" },
  { id: "outage", name: "장애 · 점검", nameEn: "Outage · Maintenance" },
  { id: "other", name: "기타 · 버그/제안", nameEn: "Other · Bugs & Ideas" },
];
const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const RECOVERY_PATHS = [
  { id: "one", ko: "OpenCard One 직접 가입", en: "Signed up directly on OpenCard One" },
  { id: "google", ko: "Google 로그인", en: "Google sign-in" },
  { id: "web_cloud", ko: "기존 OpenCard Web Cloud", en: "Legacy OpenCard Web Cloud" },
  { id: "joygonews", ko: "기존 조이고뉴스 2", en: "Legacy JoyGoNews 2" },
  { id: "jega_tv", ko: "기존 JEGA TV", en: "Legacy JEGA TV" },
  { id: "message", ko: "기존 OpenCard Message", en: "Legacy OpenCard Message" },
  { id: "unknown", ko: "잘 모르겠음", en: "Not sure" },
];
const RECOVERY_PATH_BY_ID = Object.fromEntries(RECOVERY_PATHS.map((p) => [p.id, p]));
const APPEAL_REASONS = [
  { id: "ip_multi_account", ko: "다중 계정 동일 IP 감지 (ip_multi_account)", en: "Multiple accounts on the same IP (ip_multi_account)" },
  { id: "traffic_suspend", ko: "트래픽·리소스 자동 모니터링에 의한 자동 중지 (traffic_suspend)", en: "Automatic suspension by traffic/resource monitoring (traffic_suspend)" },
  { id: "abuse_proxy", ko: "프록시·VPN 등 이용약관 위반 (abuse_proxy)", en: "Proxy/VPN or other Terms violation (abuse_proxy)" },
  { id: "disposable_email", ko: "일회용 이메일 미변경 (disposable_email)", en: "Disposable email not updated (disposable_email)" },
  { id: "other", ko: "기타", en: "Other" },
];
const APPEAL_REASON_BY_ID = Object.fromEntries(APPEAL_REASONS.map((r) => [r.id, r]));
// 모든 항소 안내(메일·양식·접수 확인)에 공통으로 포함되는 규정 문구
const APPEAL_RULES_KO = [
  "정지일로부터 30일 이내에 항소하지 않으면 계정이 자동 삭제 및 영구 차단됩니다.",
  "항소 기회는 단 한 번뿐이므로 증거와 사유를 갖춰 신중하게 제출해야 합니다.",
  "제출한 항소가 기각될 경우 즉시 영구 차단 처리됩니다.",
];
const APPEAL_RULES_EN = [
  "If you do not appeal within 30 days from the suspension date, the account will be automatically deleted and permanently blocked.",
  "You have only ONE appeal chance — submit carefully with evidence and reasons.",
  "If your appeal is rejected, the account is permanently blocked immediately.",
];
const MAX_APPEAL_EXPLANATION = 4000;
const MAX_APPEAL_LINKS = 2000;
const MAX_APPEAL_EVIDENCE = 4000;
function appealReasonLabel(id, ko) {
  const r = APPEAL_REASON_BY_ID[id] || APPEAL_REASON_BY_ID.other;
  return ko ? r.ko : r.en;
}
function buildAppealMessage(a, ko) {
  const indented = (text) => String(text || "").split(/\r?\n/).map((line) => "   " + line).join("\n");
  if (ko) {
    return [
      "[계정 정지 항소]",
      "",
      "■ 정지된 계정 이메일: " + a.accountEmail,
      "■ 정지 사유: " + appealReasonLabel(a.reasonCode, true) + " (" + a.reasonCode + ")",
      "■ 상세 해명 / 소명 내용:",
      indented(a.explanation),
      "",
      "■ 증거 자료 링크:",
      a.evidenceLinks ? indented(a.evidenceLinks) : "   (입력 없음)",
      "",
      "■ 증빙 상세 내역:",
      indented(a.evidenceDetail),
      "",
      "[항소 규정]",
      ...APPEAL_RULES_KO.map((r) => "• " + r),
    ].join("\n");
  }
  return [
    "[Account Suspension Appeal]",
    "",
    "■ Suspended account email: " + a.accountEmail,
    "■ Suspension reason: " + appealReasonLabel(a.reasonCode, false) + " (" + a.reasonCode + ")",
    "■ Explanation:",
    indented(a.explanation),
    "",
    "■ Evidence links:",
    a.evidenceLinks ? indented(a.evidenceLinks) : "   (none)",
    "",
    "■ Evidence details:",
    indented(a.evidenceDetail),
    "",
    "[Appeal rules]",
    ...APPEAL_RULES_EN.map((r) => "• " + r),
  ].join("\n");
}
function buildAppealAdminHtml(t) {
  const a = t.appeal || {};
  const rows = [
    ["정지된 계정 이메일", a.accountEmail || t.email],
    ["정지 사유", appealReasonLabel(a.reasonCode, true) + " (" + (a.reasonCode || "-") + ")"],
    ["상세 해명 / 소명", a.explanation || "—"],
    ["증거 자료 링크", a.evidenceLinks || "—"],
    ["증빙 상세 내역", a.evidenceDetail || "—"],
    ["규정 확인", a.confirmRules ? "확인함" : "미확인"],
  ];
  return rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#64748b;font-size:13px;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 6px 6px 16px;color:#0f172a;font-size:13px;font-weight:600;word-break:break-word;white-space:pre-wrap">${esc(v)}</td></tr>`).join("");
}
const MAX_RECOVERY_COUNTRY = 120;
const MAX_RECOVERY_SERVICES = 2000;
const MAX_RECOVERY_TIMING = 3000;

const STATUS_IDS = ["open", "in_progress", "resolved"];
const STATUS_LABELS = {
  open: { ko: "접수됨", en: "Open" },
  in_progress: { ko: "처리 중", en: "In Progress" },
  resolved: { ko: "답변 완료", en: "Resolved" },
};

const ASSET_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
};

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function json(data, status = 200, extra = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    ...extra,
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function rid(prefix) {
  const rnd = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rnd, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${hex}`;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function kstDate(ts = Date.now()) {
  return new Date(ts + KST_OFFSET).toISOString().slice(0, 10);
}

function kstYyMmDd(ts = Date.now()) {
  const k = new Date(ts + KST_OFFSET);
  return String(k.getUTCFullYear()).slice(2) + pad2(k.getUTCMonth() + 1) + pad2(k.getUTCDate());
}

function fmtKst(iso, en = false) {
  const ms = typeof iso === "number" ? iso : Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const k = new Date(ms + KST_OFFSET);
  const y = k.getUTCFullYear();
  const mo = k.getUTCMonth() + 1;
  const d = k.getUTCDate();
  const hh = pad2(k.getUTCHours());
  const mm = pad2(k.getUTCMinutes());
  if (en) {
    const mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${mons[mo - 1]} ${d}, ${y} ${hh}:${mm} KST`;
  }
  return `${y}. ${mo}. ${d}. ${hh}:${mm} KST`;
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

function escNl(s) {
  return esc(s).replace(/\r?\n/g, "<br>");
}

function normalizeEmail(s) {
  const e = String(s == null ? "" : s).trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254 ? e : null;
}

function parseTicketNo(s) {
  const t = String(s == null ? "" : s).trim().toUpperCase().replace(/^#/, "");
  return TICKET_RE.test(t) ? t : null;
}

function makeTicketNo(now = Date.now()) {
  const rnd = crypto.getRandomValues(new Uint8Array(2));
  const hex = Array.from(rnd, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `OC-${kstYyMmDd(now)}-${hex}`;
}

async function sha16(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)));
  return Array.from(new Uint8Array(d)).slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function categoryLabel(catId, ko) {
  const c = CATEGORY_BY_ID[catId] || CATEGORY_BY_ID.other;
  return ko ? c.name : c.nameEn;
}

function statusLabel(status, ko) {
  const s = STATUS_LABELS[status] || STATUS_LABELS.open;
  return ko ? s.ko : s.en;
}

function recoveryPathLabel(id, ko) {
  const p = RECOVERY_PATH_BY_ID[id] || RECOVERY_PATH_BY_ID.unknown;
  return ko ? p.ko : p.en;
}

function buildRecoveryMessage(r, ko) {
  const pathLabel = recoveryPathLabel(r.signupPath, ko);
  const services = String(r.services || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const indented = (text) => String(text || "").split(/\r?\n/).map((line) => "   " + line).join("\n");
  if (ko) {
    return [
      "[계정 복구 요청]",
      "",
      "■ 복구할 계정 (원래 사용하던 이메일): " + r.accountEmail,
      "■ 회신받을 이메일 (현재 연락 가능한 이메일): " + r.replyEmail,
      "■ 가입한 경로: " + pathLabel + " (" + r.signupPath + ")",
      "■ 주로 사용하는 국가 / 최근 접속 국가: " + r.country,
      "■ 사용 중인 서비스 · 보유 인스턴스명:",
      services.length ? services.map((s) => "   - " + s).join("\n") : "   -",
      "■ 대략적인 가입/마지막 로그인 시기 및 추가 설명:",
      r.timing ? indented(r.timing) : "   (작성 안 함)",
    ].join("\n");
  }
  return [
    "[Account Recovery Request]",
    "",
    "■ Account email (the email you originally used): " + r.accountEmail,
    "■ Reply email (where we can currently reach you): " + r.replyEmail,
    "■ Sign-up route: " + pathLabel + " (" + r.signupPath + ")",
    "■ Main country / recent sign-in country: " + r.country,
    "■ Services in use · instance name(s):",
    services.length ? services.map((s) => "   - " + s).join("\n") : "   -",
    "■ Approximate sign-up / last sign-in time and additional details:",
    r.timing ? indented(r.timing) : "   (not provided)",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/* Tickets (Workers KV)                                                */
/* ------------------------------------------------------------------ */

async function getTicket(env, no) {
  const t = await env.SUPPORT_KV.get(TICKET_PREFIX + no, "json");
  return t && typeof t === "object" && t.no ? t : null;
}

async function putTicket(env, ticket) {
  await env.SUPPORT_KV.put(TICKET_PREFIX + ticket.no, JSON.stringify(ticket));
}

async function listTickets(env) {
  const out = [];
  let cursor = undefined;
  for (let guard = 0; guard < 50; guard++) {
    const res = await env.SUPPORT_KV.list({ prefix: TICKET_PREFIX, cursor, limit: 1000 });
    for (const k of res.keys) {
      const t = await env.SUPPORT_KV.get(k.name, "json");
      if (t && t.no) out.push(t);
    }
    if (res.list_complete || !res.cursor) break;
    cursor = res.cursor;
  }
  out.sort((a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt));
  return out;
}

function publicTicket(t) {
  return {
    no: t.no,
    subject: t.subject,
    category: t.category,
    status: t.status,
    lang: t.lang || "ko",
    message: t.message,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    statusUpdatedAt: t.statusUpdatedAt || null,
    recovery: t.recovery || null,
    appeal: t.appeal || null,
    replies: (t.replies || []).map((r) => ({ at: r.at, message: r.message, by: r.by || "support" })),
  };
}

async function bumpRate(env, key, max) {
  const cur = (await env.SUPPORT_KV.get(key, "json")) || { c: 0 };
  if ((cur.c || 0) >= max) return false;
  await env.SUPPORT_KV.put(key, JSON.stringify({ c: (cur.c || 0) + 1 }), { expirationTtl: 3600 });
  return true;
}

/* ------------------------------------------------------------------ */
/* Email (Resend)                                                      */
/* ------------------------------------------------------------------ */

async function sendMail(env, { to, subject, html: bodyHtml, text, replyTo, headers }) {
  const key = env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "RESEND_API_KEY not configured" };
  const recipients = (Array.isArray(to) ? to : [to])
    .map((addr) => String(addr == null ? "" : addr).trim())
    .filter(Boolean);
  if (!recipients.length) return { ok: false, error: "recipient not configured" };
  try {
    const payload = { from: EMAIL_FROM, to: recipients, subject, html: bodyHtml, text };
    if (replyTo) payload.reply_to = replyTo;
    if (headers) payload.headers = headers;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      status: res.status,
      id: data && data.id ? data.id : null,
      error: res.ok ? null : (data && (data.message || data.name)) || `HTTP ${res.status}`,
    };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
}

function emailShell(lang, { title, badge, badgeColor, bodyRows, introHtml, intro, buttonText, buttonUrl, footNote, footerLine }) {
  const ko = lang !== "en";
  const rows = (bodyRows || [])
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#64748b;font-size:13px;white-space:nowrap;vertical-align:top">${esc(k)}</td>` +
        `<td style="padding:6px 0 6px 16px;color:#0f172a;font-size:13px;font-weight:600;word-break:break-word">${esc(v)}</td></tr>`
    )
    .join("");
  const introBlock = introHtml || (intro ? `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#334155">${intro}</p>` : "");
  return `<!doctype html><html lang="${ko ? "ko" : "en"}"><body style="margin:0;background:#f1f5f9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
<tr><td style="background:#0b1220;padding:20px 24px">
  <div style="color:#ffffff;font-size:17px;font-weight:800;letter-spacing:-0.2px">OpenCard <span style="color:#7fa2ff">Support</span></div>
  <div style="color:#94a3b8;font-size:12px;margin-top:3px">support.opencard.uk</div>
</td></tr>
<tr><td style="padding:24px 24px 8px">
  ${badge ? `<div style="display:inline-block;background:${badgeColor || "#e2e8f0"};color:#ffffff;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;margin-bottom:12px">${esc(badge)}</div>` : ""}
  <h1 style="margin:0 0 10px;font-size:20px;line-height:1.35;color:#0f172a">${esc(title)}</h1>
  ${introBlock}
  ${rows ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;margin:6px 0 16px">${rows}</table>` : ""}
  ${buttonUrl ? `<div style="margin:18px 0 6px"><a href="${esc(buttonUrl)}" style="display:inline-block;background:#2f5bff;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:11px 20px;border-radius:10px">${esc(buttonText || (ko ? "문의 확인하기" : "View your request"))}</a></div>` : ""}
</td></tr>
<tr><td style="padding:14px 24px 22px">
  <p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.6">${footNote || ""}</p>
</td></tr>
</table>
<p style="max-width:580px;margin:14px auto 0;color:#94a3b8;font-size:11px;line-height:1.6;text-align:center">${footerLine || (ko ? "이 메일은 support.opencard.uk에서 접수하신 문의에 대해 발송되었습니다." : "This email was sent about a support request submitted on support.opencard.uk.")}</p>
</body></html>`;
}

function lookupUrl(no) {
  return `${SITE_URL}/?no=${encodeURIComponent(no)}#lookup`;
}

function buildTicketReceivedEmail(t) {
  const ko = t.lang !== "en";
  const rec = t.category === "account-recovery";
  const appeal = t.category === "appeal";
  const cat = categoryLabel(t.category, ko);
  const st = statusLabel(t.status, ko);
  const url = lookupUrl(t.no);
  const subject = rec
    ? (ko ? `[OpenCard Support] 계정 복구 요청이 접수되었습니다 · ${t.no}` : `[OpenCard Support] Your account recovery request was received · ${t.no}`)
    : (appeal
      ? (ko ? `[OpenCard Support] 계정 정지 항소가 접수되었습니다 · ${t.no}` : `[OpenCard Support] Your account suspension appeal was received · ${t.no}`)
      : (ko ? `[OpenCard Support] 문의가 접수되었습니다 · ${t.no}` : `[OpenCard Support] Your request was received · ${t.no}`));
  const recRows = rec && t.recovery
    ? [
        [ko ? "복구할 계정" : "Account to recover", t.recovery.accountEmail],
        [ko ? "회신 이메일" : "Reply email", t.recovery.replyEmail || t.email],
      ]
    : (appeal && t.appeal ? [
        [ko ? "정지된 계정 이메일" : "Suspended account email", t.appeal.accountEmail || t.email],
        [ko ? "정지 사유" : "Suspension reason", appealReasonLabel(t.appeal.reasonCode, ko) + " (" + (t.appeal.reasonCode || "-") + ")"],
      ] : []);
  const appealRulesHtml = appeal
    ? (ko
        ? `<div style="margin:0 0 14px;padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;font-size:13px;line-height:1.7;color:#7f1d1d"><b>항소 안내</b><br>${APPEAL_RULES_KO.map((r) => "• " + esc(r)).join("<br>")}</div>`
        : `<div style="margin:0 0 14px;padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;font-size:13px;line-height:1.7;color:#7f1d1d"><b>Appeal notice</b><br>${APPEAL_RULES_EN.map((r) => "• " + esc(r)).join("<br>")}</div>`)
    : "";
  const html = emailShell(ko ? "ko" : "en", {
    badge: appeal ? (ko ? "항소 접수 완료" : "Appeal received") : (ko ? "접수 완료" : "Received"),
    badgeColor: appeal ? "#b91c1c" : (rec ? "#7c3aed" : "#2563eb"),
    title: appeal
      ? (ko ? "계정 정지 항소가 접수되었습니다" : "Your account suspension appeal has been received")
      : (rec
        ? (ko ? "계정 복구 요청이 접수되었습니다" : "Your account recovery request has been received")
        : (ko ? "문의가 접수되었습니다" : "Your request has been received")),
    introHtml: appeal ? appealRulesHtml + `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#334155">${ko ? "항소가 접수되었습니다. 제출하신 해명과 증거를 검토한 뒤 티켓 번호로 결과를 안내해 드립니다." : "Your appeal has been received. We will review your explanation and evidence and reply under the ticket number below."}</p>` : undefined,
    intro: rec
      ? (ko
          ? "계정 복구 요청이 접수되었습니다. 아래 본인 확인 정보를 OpenCard 계정 기록과 대조한 뒤, 회신 이메일로 결과를 안내해 드립니다."
          : "Your account recovery request has been received. We will compare the verification details below with your OpenCard account records and reply to your contact email.")
      : (ko
          ? "문의해 주셔서 감사합니다. 접수 내용을 확인한 뒤 아래 티켓 번호로 진행 상황과 답변을 안내해 드립니다."
          : "Thank you for contacting OpenCard Support. We will review your request and post updates and replies under the ticket number below."),
    bodyRows: [
      ...recRows,
      [ko ? "티켓 번호" : "Ticket number", t.no],
      [ko ? "분류" : "Category", cat],
      [ko ? "제목" : "Subject", t.subject],
      [ko ? "접수 시각" : "Submitted", fmtKst(t.createdAt, !ko)],
      [ko ? "현재 상태" : "Status", st],
    ],
    buttonText: ko ? "문의 조회하기" : "View your request",
    buttonUrl: url,
    footNote: ko
      ? "조회하시려면 문의 조회 화면에서 <b>티켓 번호</b>와 접수하신 <b>이메일 주소</b>를 입력해 주세요. 이 메일에 답장하시면 cloud@opencard.uk로 전달됩니다."
      : "To check progress, enter the <b>ticket number</b> and the <b>email address</b> you used. Replies to this email reach cloud@opencard.uk.",
  });
  const textLines = [
    subject,
    "",
    ko ? "문의가 접수되었습니다." : "Your request has been received.",
  ];
  for (const [k, v] of recRows) textLines.push(`${k}: ${v}`);
  textLines.push(
    `${ko ? "티켓 번호" : "Ticket number"}: ${t.no}`,
    `${ko ? "분류" : "Category"}: ${cat}`,
    `${ko ? "제목" : "Subject"}: ${t.subject}`,
    `${ko ? "접수 시각" : "Submitted"}: ${fmtKst(t.createdAt, !ko)}`,
    "",
    `${ko ? "문의 조회" : "Check your request"}: ${url}`
  );
  const text = textLines.join("\n");
  return { subject, html, text };
}

function buildReplyEmail(t, reply) {
  const ko = t.lang !== "en";
  const rec = t.category === "account-recovery";
  const cat = categoryLabel(t.category, ko);
  const st = statusLabel(t.status, ko);
  const url = lookupUrl(t.no);
  const subject = rec
    ? (ko ? `[OpenCard Support] 계정 복구 요청에 답변이 등록되었습니다 · ${t.no}` : `[OpenCard Support] A reply to your account recovery request has been posted · ${t.no}`)
    : (ko ? `[OpenCard Support] 문의 답변이 등록되었습니다 · ${t.no}` : `[OpenCard Support] A reply has been posted · ${t.no}`);
  const html = emailShell(ko ? "ko" : "en", {
    badge: ko ? "답변 등록" : "Reply posted",
    badgeColor: "#16a34a",
    title: rec
      ? (ko ? "계정 복구 요청에 답변이 등록되었습니다" : "A reply has been posted to your account recovery request")
      : (ko ? "문의하신 내용에 답변이 등록되었습니다" : "A reply has been posted to your request"),
    introHtml: `<div style="margin:0 0 14px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;line-height:1.7;color:#1e293b">${escNl(reply.message)}</div>`,
    bodyRows: [
      [ko ? "티켓 번호" : "Ticket number", t.no],
      [ko ? "분류" : "Category", cat],
      [ko ? "제목" : "Subject", t.subject],
      [ko ? "현재 상태" : "Status", st],
      [ko ? "답변 시각" : "Replied", fmtKst(reply.at, !ko)],
    ],
    buttonText: ko ? "답변 확인하기" : "View the reply",
    buttonUrl: url,
    footNote: ko
      ? "전체 대화와 추가 답변은 문의 조회 화면에서 <b>티켓 번호</b>와 <b>이메일 주소</b>로 확인할 수 있습니다. 이 메일에 답장하시면 cloud@opencard.uk로 전달됩니다."
      : "You can see the full conversation and any further replies on the ticket lookup page with your ticket number and email address. Replies to this email reach cloud@opencard.uk.",
  });
  const text = [
    subject,
    "",
    reply.message,
    "",
    `${ko ? "티켓 번호" : "Ticket number"}: ${t.no}`,
    `${ko ? "제목" : "Subject"}: ${t.subject}`,
    `${ko ? "상태" : "Status"}: ${st}`,
    `${ko ? "답변 확인" : "View the reply"}: ${url}`,
  ].join("\n");
  return { subject, html, text };
}

function buildStatusEmail(t, prevStatus) {
  const ko = t.lang !== "en";
  const url = lookupUrl(t.no);
  const prevL = statusLabel(prevStatus, ko);
  const nowL = statusLabel(t.status, ko);
  const subject = ko
    ? `[OpenCard Support] 문의 상태가 변경되었습니다 · ${t.no}`
    : `[OpenCard Support] Ticket status updated · ${t.no}`;
  const html = emailShell(ko ? "ko" : "en", {
    badge: ko ? "상태 변경" : "Status updated",
    badgeColor: "#2563eb",
    title: ko ? "문의 상태가 변경되었습니다" : "Your ticket status has changed",
    intro: ko
      ? `문의하신 "${t.subject}"의 처리 상태가 아래와 같이 변경되었습니다.`
      : `The status of your request "${t.subject}" has changed as shown below.`,
    bodyRows: [
      [ko ? "티켓 번호" : "Ticket number", t.no],
      [ko ? "제목" : "Subject", t.subject],
      [ko ? "이전 상태" : "Previous status", prevL],
      [ko ? "현재 상태" : "Current status", nowL],
      [ko ? "변경 시각" : "Updated", fmtKst(t.statusUpdatedAt || t.updatedAt, !ko)],
    ],
    buttonText: ko ? "문의 확인하기" : "View your request",
    buttonUrl: url,
    footNote: ko
      ? "전체 대화는 문의 조회 화면에서 <b>티켓 번호</b>와 <b>이메일 주소</b>로 확인할 수 있습니다."
      : "You can see the full conversation on the ticket lookup page with your ticket number and email address.",
  });
  const text = [
    subject,
    "",
    `${ko ? "티켓 번호" : "Ticket number"}: ${t.no}`,
    `${ko ? "제목" : "Subject"}: ${t.subject}`,
    `${ko ? "상태" : "Status"}: ${prevL} -> ${nowL}`,
    `${ko ? "문의 확인" : "View your request"}: ${url}`,
  ].join("\n");
  return { subject, html, text };
}

function buildAdminNewEmail(t) {
  const ko = true;
  const rec = t.category === "account-recovery";
  const appeal = t.category === "appeal";
  const cat = categoryLabel(t.category, ko);
  const rows = [];
  if (rec && t.recovery) {
    rows.push(
      ["복구할 계정", t.recovery.accountEmail],
      ["회신 이메일", t.recovery.replyEmail || t.email],
      ["가입 경로", `${t.recovery.signupPathLabel || recoveryPathLabel(t.recovery.signupPath, true)} (${t.recovery.signupPath})`],
      ["국가", t.recovery.country],
    );
  }
  if (appeal && t.appeal) {
    rows.push(
      ["정지된 계정 이메일", t.appeal.accountEmail || t.email],
      ["정지 사유", appealReasonLabel(t.appeal.reasonCode, true) + " (" + (t.appeal.reasonCode || "-") + ")"],
    );
  }
  rows.push(
    ["티켓 번호", t.no],
    ["분류", cat],
    ["이름", t.name],
    ["이메일", t.email],
    ["선호 언어", t.lang === "en" ? "English" : "한국어"],
    ["접수 시각", fmtKst(t.createdAt, false)],
  );
  const appealBlock = appeal ? `<div style="margin:0 0 14px;padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px"><div style="font-size:12px;font-weight:800;color:#b91c1c;margin-bottom:6px">항소 내용</div><table role="presentation" cellpadding="0" cellspacing="0" style="width:100%">${buildAppealAdminHtml(t)}</table></div>` : "";
  const html = emailShell("ko", {
    badge: appeal ? "계정 정지 항소" : (rec ? "계정 복구 요청" : "새 문의"),
    badgeColor: appeal ? "#b91c1c" : (rec ? "#7c3aed" : (t.category === "outage" ? "#dc2626" : "#2563eb")),
    title: appeal ? `새 계정 정지 항소가 접수되었습니다: ${t.subject}` : (rec ? `새 계정 복구 요청이 접수되었습니다: ${t.subject}` : `새 문의가 접수되었습니다: ${t.subject}`),
    introHtml: appealBlock + `<div style="margin:0 0 14px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:13.5px;line-height:1.7;color:#1e293b">${escNl(t.message)}</div>`,
    bodyRows: rows,
    buttonText: "관리자 콘솔에서 열기",
    buttonUrl: `${SITE_URL}/admin`,
    footNote: "답변은 관리자 콘솔에서 등록하면 접수하신 이메일로 자동 발송됩니다.",
    footerLine: `이 메일은 support.opencard.uk 새 문의 알림으로 ${ADMIN_EMAILS.join(", ")}에 발송되었습니다.`,
  });
  const subject = appeal
    ? `[OpenCard Support] 새 계정 정지 항소 ${t.no} · ${t.subject}`
    : (rec
      ? `[OpenCard Support] 새 계정 복구 요청 ${t.no} · ${t.subject}`
      : `[OpenCard Support] 새 문의 ${t.no} · ${t.subject}`);
  const textLines = [subject, ""];
  for (const [k, v] of rows) textLines.push(`${k}: ${v}`);
  textLines.push("", t.message, "", `관리자 콘솔: ${SITE_URL}/admin`);
  const text = textLines.join("\n");
  return { subject, html, text };
}

/* ------------------------------------------------------------------ */
/* Handlers: public                                                    */
/* ------------------------------------------------------------------ */

async function limitTicketRate(env, request, email, extraEmails) {
  const day = kstDate(Date.now());
  const ip = String(request.headers.get("CF-Connecting-IP") || "").trim();
  if (ip) {
    const ipKey = `rl:ip:${await sha16(ip)}:${day}`;
    if (!(await bumpRate(env, ipKey, MAX_TICKETS_PER_HOUR))) return false;
  }
  const emKey = `rl:em:${await sha16(email)}:${day}`;
  if (!(await bumpRate(env, emKey, MAX_TICKETS_PER_HOUR))) return false;
  for (const em of extraEmails || []) {
    if (!em || em === email) continue;
    const key = `rl:rec:${await sha16(em)}:${day}`;
    if (!(await bumpRate(env, key, MAX_TICKETS_PER_HOUR))) return false;
  }
  return true;
}

async function allocateTicketNo(env, nowMs) {
  for (let i = 0; i < 6; i++) {
    const cand = makeTicketNo(nowMs);
    const exists = await env.SUPPORT_KV.get(TICKET_PREFIX + cand, "text");
    if (!exists) return cand;
  }
  return null;
}

async function storeAndNotifyTicket(env, ticket, replyToEmail) {
  await putTicket(env, ticket);
  const mail = buildTicketReceivedEmail(ticket);
  const toUser = await sendMail(env, {
    to: ticket.email, subject: mail.subject, html: mail.html, text: mail.text, replyTo: REPLY_TO,
  });
  const adminMail = buildAdminNewEmail(ticket);
  const toAdmin = await sendMail(env, {
    to: ADMIN_EMAILS, subject: adminMail.subject, html: adminMail.html, text: adminMail.text, replyTo: replyToEmail || ticket.email,
  });
  ticket.events.push({
    at: new Date().toISOString(),
    type: "email",
    detail: `confirmation:${toUser.ok ? "sent" : "failed"} admin:${toAdmin.ok ? "sent" : "failed"}`,
  });
  await putTicket(env, ticket);
  return { confirmation: !!toUser.ok, admin: !!toAdmin.ok };
}

async function handleCreateTicket(request, env) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, code: "invalid_body" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, code: "invalid_body" }, 400);
  // hidden honeypot field: real users never fill it
  if (String(b.website || "").trim()) return json({ ok: false, code: "rejected" }, 400);

  const name = String(b.name || "").trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
  const email = normalizeEmail(b.email);
  const category = CATEGORY_BY_ID[b.category] ? b.category : "other";
  const subject = String(b.subject || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_SUBJECT);
  const message = String(b.message || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_MESSAGE);
  const lang = b.lang === "en" ? "en" : "ko";

  if (!name) return json({ ok: false, code: "name_required" }, 400);
  if (!email) return json({ ok: false, code: "invalid_email" }, 400);
  if (subject.length < 2) return json({ ok: false, code: "subject_required" }, 400);
  if (message.length < 10) return json({ ok: false, code: "message_too_short" }, 400);

  const nowMs = Date.now();
  if (!(await limitTicketRate(env, request, email))) return json({ ok: false, code: "rate_limited" }, 429);

  const nowIso = new Date(nowMs).toISOString();
  const no = await allocateTicketNo(env, nowMs);
  if (!no) return json({ ok: false, code: "server_error" }, 500);

  const ticket = {
    v: 1,
    no,
    name,
    email,
    category,
    subject,
    message,
    lang,
    status: "open",
    createdAt: nowIso,
    updatedAt: nowIso,
    statusUpdatedAt: nowIso,
    replies: [],
    events: [{ at: nowIso, type: "created", detail: "ticket_created" }],
  };
  const emailResult = await storeAndNotifyTicket(env, ticket, email);

  return json({
    ok: true,
    ticket: publicTicket(ticket),
    email: emailResult,
  });
}

async function handleCreateRecovery(request, env) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, code: "invalid_body" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, code: "invalid_body" }, 400);
  if (String(b.website || "").trim()) return json({ ok: false, code: "rejected" }, 400);

  const accountEmail = normalizeEmail(b.accountEmail);
  const replyEmail = normalizeEmail(b.replyEmail);
  const signupPath = String(b.signupPath || "").trim();
  const country = String(b.country || "").replace(/\s+/g, " ").trim().slice(0, MAX_RECOVERY_COUNTRY);
  const services = String(b.services || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_RECOVERY_SERVICES);
  const timing = String(b.timing || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_RECOVERY_TIMING);
  const lang = b.lang === "en" ? "en" : "ko";

  if (!accountEmail) return json({ ok: false, code: "invalid_account_email" }, 400);
  if (!replyEmail) return json({ ok: false, code: "invalid_reply_email" }, 400);
  if (!RECOVERY_PATH_BY_ID[signupPath]) return json({ ok: false, code: "invalid_signup_path" }, 400);
  if (country.length < 2) return json({ ok: false, code: "country_required" }, 400);
  if (services.length < 2) return json({ ok: false, code: "services_required" }, 400);

  const nowMs = Date.now();
  if (!(await limitTicketRate(env, request, replyEmail, [accountEmail]))) {
    return json({ ok: false, code: "rate_limited" }, 429);
  }
  const nowIso = new Date(nowMs).toISOString();
  const no = await allocateTicketNo(env, nowMs);
  if (!no) return json({ ok: false, code: "server_error" }, 500);

  const pathDef = RECOVERY_PATH_BY_ID[signupPath];
  const recovery = {
    accountEmail,
    replyEmail,
    signupPath,
    signupPathLabel: pathDef.ko,
    country,
    services,
    timing,
  };
  const ticket = {
    v: 1,
    no,
    name: lang === "en" ? "Account recovery request" : "계정 복구 요청",
    email: replyEmail,
    replyEmail,
    category: "account-recovery",
    subject: `[계정 복구] ${accountEmail}`.slice(0, MAX_SUBJECT),
    message: buildRecoveryMessage(recovery, lang !== "en"),
    lang,
    status: "open",
    createdAt: nowIso,
    updatedAt: nowIso,
    statusUpdatedAt: nowIso,
    replies: [],
    events: [{ at: nowIso, type: "created", detail: "recovery_requested" }],
    recovery,
  };
  const emailResult = await storeAndNotifyTicket(env, ticket, replyEmail);

  return json({
    ok: true,
    ticket: publicTicket(ticket),
    email: emailResult,
  });
}

async function handleCreateAppeal(request, env) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, code: "invalid_body" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, code: "invalid_body" }, 400);
  if (String(b.website || "").trim()) return json({ ok: false, code: "rejected" }, 400);

  const accountEmail = normalizeEmail(b.accountEmail);
  const reasonCode = String(b.reasonCode || "").trim();
  const explanation = String(b.explanation || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_APPEAL_EXPLANATION);
  const evidenceLinks = String(b.evidenceLinks || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_APPEAL_LINKS);
  const evidenceDetail = String(b.evidenceDetail || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_APPEAL_EVIDENCE);
  const lang = b.lang === "en" ? "en" : "ko";
  const confirmRules = b.confirmRules === true;

  if (!accountEmail) return json({ ok: false, code: "invalid_account_email" }, 400);
  if (!APPEAL_REASON_BY_ID[reasonCode]) return json({ ok: false, code: "invalid_reason" }, 400);
  if (explanation.length < 10) return json({ ok: false, code: "explanation_too_short" }, 400);
  if (evidenceDetail.length < 10) return json({ ok: false, code: "evidence_required" }, 400);
  if (!confirmRules) return json({ ok: false, code: "rules_not_confirmed" }, 400);

  // 항소 기회는 계정당 단 1회 — 같은 계정의 기존 항소 티켓이 있으면 거절
  const appealIndexKey = "appeal_idx:" + await sha16(accountEmail);
  const indexedNo = await env.SUPPORT_KV.get(appealIndexKey, "text");
  if (indexedNo && parseTicketNo(indexedNo)) {
    const idxTicket = await getTicket(env, parseTicketNo(indexedNo));
    if (idxTicket && idxTicket.category === "appeal") {
      return json({ ok: false, code: "appeal_already_submitted", ticketNo: indexedNo, error: "이미 이 계정으로 항소가 접수되었어요. 항소 기회는 단 한 번뿐입니다." }, 409);
    }
  }
  const existingTickets = await listTickets(env);
  const existing = existingTickets.find((t) => t && t.category === "appeal" && String((t.appeal && t.appeal.accountEmail) || t.email || "").toLowerCase() === accountEmail);
  if (existing) return json({ ok: false, code: "appeal_already_submitted", ticketNo: existing.no, error: "이미 이 계정으로 항소가 접수되었어요. 항소 기회는 단 한 번뿐입니다." }, 409);

  const nowMs = Date.now();
  if (!(await limitTicketRate(env, request, accountEmail))) return json({ ok: false, code: "rate_limited" }, 429);
  const nowIso = new Date(nowMs).toISOString();
  const no = await allocateTicketNo(env, nowMs);
  if (!no) return json({ ok: false, code: "server_error" }, 500);

  const appeal = { accountEmail, reasonCode, reasonLabel: appealReasonLabel(reasonCode, true), explanation, evidenceLinks, evidenceDetail, confirmRules };
  const ticket = {
    v: 1,
    no,
    name: lang === "en" ? "Account suspension appeal" : "계정 정지 항소",
    email: accountEmail,
    category: "appeal",
    subject: `[계정 정지 항소] ${accountEmail}`.slice(0, MAX_SUBJECT),
    message: buildAppealMessage(appeal, lang !== "en"),
    lang,
    status: "open",
    createdAt: nowIso,
    updatedAt: nowIso,
    statusUpdatedAt: nowIso,
    replies: [],
    events: [{ at: nowIso, type: "created", detail: "appeal_submitted" }],
    appeal,
  };
  const emailResult = await storeAndNotifyTicket(env, ticket, accountEmail);
  try { await env.SUPPORT_KV.put(appealIndexKey, no); } catch (e) { /* best-effort */ }
  return json({ ok: true, ticket: publicTicket(ticket), email: emailResult });
}

async function handleLookup(request, env) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, code: "invalid_body" }, 400); }
  const no = parseTicketNo(b.ticketNo || b.no);
  const email = normalizeEmail(b.email);
  if (!no) return json({ ok: false, code: "invalid_ticket" }, 400);
  if (!email) return json({ ok: false, code: "invalid_email" }, 400);
  const t = await getTicket(env, no);
  if (!t || t.email !== email) return json({ ok: false, code: "not_found" }, 404);
  return json({ ok: true, ticket: publicTicket(t) });
}

/* ------------------------------------------------------------------ */
/* Handlers: admin                                                     */
/* ------------------------------------------------------------------ */

function isAdmin(request, env) {
  const tok = env.SUPPORT_ADMIN_TOKEN || "";
  if (!tok) return false;
  const auth = request.headers.get("Authorization") || "";
  const alt = request.headers.get("X-Admin-Token") || "";
  const given = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : alt.trim();
  if (given.length !== tok.length) return false;
  let diff = 0;
  for (let i = 0; i < tok.length; i++) diff |= tok.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

async function handleAdmin(request, env, url) {
  if (!isAdmin(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
  const path = url.pathname.replace(/^\/api\/admin\/?/, "");
  const method = request.method.toUpperCase();

  if ((path === "" || path === "state") && method === "GET") {
    const tickets = await listTickets(env);
    const counts = { total: tickets.length, open: 0, in_progress: 0, resolved: 0 };
    for (const t of tickets) {
      if (typeof counts[t.status] === "number") counts[t.status] += 1;
    }
    return json({
      ok: true,
      generatedAt: new Date().toISOString(),
      counts,
      categories: CATEGORIES,
      resendConfigured: !!env.RESEND_API_KEY,
      adminNotifyEmails: ADMIN_EMAILS,
      tickets: tickets.slice(0, 500),
    });
  }

  if (path === "tickets" && method === "GET") {
    return json({ ok: true, tickets: await listTickets(env) });
  }

  const replyMatch = path.match(/^tickets\/([A-Za-z0-9-]+)\/replies$/);
  if (replyMatch) {
    if (method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    const no = parseTicketNo(replyMatch[1]);
    const ticket = no ? await getTicket(env, no) : null;
    if (!ticket) return json({ ok: false, error: "not_found" }, 404);
    let b;
    try { b = await request.json(); } catch (e) { return json({ ok: false, error: "invalid_body" }, 400); }
    const message = String(b.message || "").replace(/\r\n/g, "\n").trim().slice(0, MAX_MESSAGE);
    if (!message) return json({ ok: false, error: "message_required" }, 400);
    const nowIso = new Date().toISOString();
    const reply = { id: rid("rep"), at: nowIso, message, by: "support" };
    ticket.replies = Array.isArray(ticket.replies) ? ticket.replies : [];
    ticket.replies.push(reply);
    const prevStatus = ticket.status;
    if (b.status && STATUS_IDS.includes(b.status)) {
      if (b.status !== prevStatus) {
        ticket.status = b.status;
        ticket.statusUpdatedAt = nowIso;
        ticket.events.push({ at: nowIso, type: "status", detail: `${prevStatus}->${b.status}` });
      }
    } else if (ticket.status === "open") {
      ticket.status = "in_progress";
      ticket.statusUpdatedAt = nowIso;
      ticket.events.push({ at: nowIso, type: "status", detail: "open->in_progress(auto)" });
    }
    ticket.updatedAt = nowIso;
    ticket.events.push({ at: nowIso, type: "reply", detail: reply.id });
    let notified = null;
    if (b.notify !== false) {
      const mail = buildReplyEmail(ticket, reply);
      const r = await sendMail(env, {
        to: ticket.email, subject: mail.subject, html: mail.html, text: mail.text, replyTo: REPLY_TO,
        headers: { "X-OpenCard-Ticket": ticket.no },
      });
      notified = { ok: !!r.ok, id: r.id || null, error: r.error || null };
      ticket.events.push({ at: new Date().toISOString(), type: "email", detail: `reply:${r.ok ? "sent" : "failed"}` });
    }
    await putTicket(env, ticket);
    return json({ ok: true, ticket, notified });
  }

  const ticketMatch = path.match(/^tickets\/([A-Za-z0-9-]+)$/);
  if (ticketMatch) {
    const no = parseTicketNo(ticketMatch[1]);
    if (!no) return json({ ok: false, error: "not_found" }, 404);
    if (method === "GET") {
      const ticket = await getTicket(env, no);
      if (!ticket) return json({ ok: false, error: "not_found" }, 404);
      return json({ ok: true, ticket });
    }
    if (method === "DELETE") {
      const existing = await getTicket(env, no);
      if (!existing) return json({ ok: false, error: "not_found" }, 404);
      await env.SUPPORT_KV.delete(TICKET_PREFIX + no);
      return json({ ok: true });
    }
    if (method === "PATCH") {
      const ticket = await getTicket(env, no);
      if (!ticket) return json({ ok: false, error: "not_found" }, 404);
      let b;
      try { b = await request.json(); } catch (e) { b = {}; }
      const nowIso = new Date().toISOString();
      const prevStatus = ticket.status;
      let statusChanged = false;
      if (b.status && STATUS_IDS.includes(b.status) && b.status !== ticket.status) {
        ticket.status = b.status;
        ticket.statusUpdatedAt = nowIso;
        ticket.events.push({ at: nowIso, type: "status", detail: `${prevStatus}->${b.status}` });
        statusChanged = true;
      }
      if (typeof b.category === "string" && CATEGORY_BY_ID[b.category]) ticket.category = b.category;
      if (typeof b.subject === "string" && b.subject.trim()) ticket.subject = b.subject.trim().slice(0, MAX_SUBJECT);
      ticket.updatedAt = nowIso;
      let notified = null;
      if (statusChanged && b.notify) {
        const mail = buildStatusEmail(ticket, prevStatus);
        const r = await sendMail(env, {
          to: ticket.email, subject: mail.subject, html: mail.html, text: mail.text, replyTo: REPLY_TO,
          headers: { "X-OpenCard-Ticket": ticket.no },
        });
        notified = { ok: !!r.ok, id: r.id || null, error: r.error || null };
        ticket.events.push({ at: new Date().toISOString(), type: "email", detail: `status:${r.ok ? "sent" : "failed"}` });
      }
      await putTicket(env, ticket);
      return json({ ok: true, ticket, notified });
    }
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }

  return json({ ok: false, error: "not_found" }, 404);
}

/* ------------------------------------------------------------------ */
/* Static assets + router                                              */
/* ------------------------------------------------------------------ */

function serveAsset(pathname) {
  let key = pathname === "/" ? "/index.html" : pathname;
  if (key === "/terms") key = "/terms.html";
  else if (key === "/privacy") key = "/privacy.html";
  else if (key === "/admin") key = "/admin.html";
  if (!ASSETS[key]) return null;
  const ext = (key.match(/\.[a-z0-9]+$/i) || [""])[0].toLowerCase();
  const type = ASSET_TYPES[ext] || "application/octet-stream";
  const cache = ext === ".html" || ext === ".txt" || ext === ".xml" ? "no-cache" : "public, max-age=300";
  return new Response(ASSETS[key], {
    status: 200,
    headers: {
      "Content-Type": type,
      "Cache-Control": cache,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src 'self' data: https://cdn.jsdelivr.net; img-src 'self' data:; connect-src 'self' https://koreabrawl.duckdns.org https://cloudflareinsights.com https://status.opencard.uk; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    },
  });
}

async function handleFetch(request, env) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const path = url.pathname;

  if (method === "OPTIONS" && path.startsWith("/api/")) {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Token",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  if (path === "/api/health" && (method === "GET" || method === "HEAD")) {
    return json({ ok: true, service: "opencard-support", time: new Date().toISOString() });
  }

  if (path === "/api/recovery" && method === "POST") return handleCreateRecovery(request, env);
  if (path === "/api/appeal" && method === "POST") return handleCreateAppeal(request, env);
  if (path === "/api/tickets" && method === "POST") return handleCreateTicket(request, env);
  if (path === "/api/tickets/lookup" && method === "POST") return handleLookup(request, env);

  if (path.startsWith("/api/admin/") || path === "/api/admin") return handleAdmin(request, env, url);

  if (path === "/api" || path.startsWith("/api/")) {
    return json({ ok: false, error: "not_found" }, 404);
  }

  if (method !== "GET" && method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const asset = serveAsset(path);
  if (asset) return asset;

  const notFound = ASSETS["/404.html"];
  if (notFound) {
    return new Response(notFound, {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" },
    });
  }
  return new Response("Not Found", { status: 404 });
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await handleFetch(request, env);
    } catch (e) {
      return json({ ok: false, error: "internal_error", message: String(e && e.message ? e.message : e) }, 500);
    }
  },
};
