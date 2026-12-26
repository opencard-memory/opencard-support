# OpenCard Support — support.opencard.uk

OpenCard 고객지원 포털(도움말 센터 · 문의 접수 · 티켓 조회 · 관리자 콘솔)입니다.
`status.opencard.uk`와 같은 **Cloudflare Workers + Workers KV + Resend** 독립 인프라로 동작하며, 함안 홈서버(`opencard`)가 꺼져 있어도 살아 있습니다.

- 라이브: https://support.opencard.uk/
- 관리자 콘솔: https://support.opencard.uk/admin
- 실시간 서비스 상태(연동): https://status.opencard.uk/

## 구성

| 항목 | 내용 |
| --- | --- |
| Worker | `opencard-support` — 단일 ES 모듈(`dist/worker.js`, `scripts/build.py`가 `public/*`를 `ASSETS`로 주입), 정적 페이지·API·이메일 모두 처리 |
| KV | 네임스페이스 `opencard-support`(`5bf604f6e2904052b0b3c3927d01e386`), 바인딩 `SUPPORT_KV` — 키 `ticket:<OC-YYMMDD-XXXX>`, 비율 제한 `rl:ip:*`/`rl:em:*`(TTL 1시간) |
| 도메인 | Cloudflare DNS `support.opencard.uk` 프록시 AAAA `100::` + Worker Route `support.opencard.uk/*` → `opencard-support` |
| 이메일 | Resend, 발신 `OpenCard Support <support@opencard.uk>` (verified 도메인 `opencard.uk`), Reply-To `cloud@opencard.uk`, 관리자 알림 수신 `chinajaemyeong@gmail.com`·`cloud@opencard.uk` |
| 시크릿 | `SUPPORT_ADMIN_TOKEN`(관리자 콘솔/API), `RESEND_API_KEY` — 금고에 보관, 저장소에 커밋 안 함 |

## 기능

- **도움말 센터(FAQ)**: 6개 카테고리 · 38개 문서(KO/EN) — OpenCard One(통합 계정·2FA·복구 코드·패스키·기기/앱 관리), OpenCard Cloud(무료 Alpine 컨테이너·SSH·도메인/포트·디스크·트래픽 감시), OpenCard AI / AI Studio(API 키·분당 제한 없음), OpenCard API & 요금제(콘솔·문서·Free/PAYG·월간 한도/단가), 장애·점검(`status.opencard.uk` 연동·12/24~25 정기점검), 기타(응답 시간·운영자·약관·개인정보)
  - 실시간 검색(제목·본문·양 언어, 키워드 하이라이트), 카테고리 타일/칩 필터, 아코디언(`<details>`), 관련 링크 버튼
- **실시간 상태 연동**: `https://status.opencard.uk/api/status`를 읽어 상단에 전체 상태(정상/지연/장애/점검)와 예정된 정기점검을 표시
- **문의·티켓 접수**: 이름·이메일·분류·제목·내용 → 티켓 번호 `OC-YYMMDD-XXXX` 발급 → 접수 확인 메일(사용자 언어) + 새 문의 알림 메일(`chinajaemyeong@gmail.com`, `cloud@opencard.uk`) → 성공 카드(번호 복사·조회 이동)
  - 허니팟 필드, 이메일/IP 해시 기반 시간당 10건 비율 제한, 서버 측 입력 검증
- **계정 복구(Account Recovery) 별도 탭**: 상단 `계정 복구` 탭 또는 `/?tab=recovery&email=...`(원래 사용하던 이메일 자동 채움)로 진입 → 원래 사용하던 이메일(복구할 계정)·회신받을 이메일(현재 연락 가능한 이메일)·가입 경로(OpenCard One/Google/기존 Web Cloud/조이고뉴스 2/JEGA TV/Message/모름)·주로 사용하는 국가·사용 서비스/인스턴스명·가입·마지막 로그인 시기 및 추가 설명을 구조화된 `account-recovery` 티켓(`[계정 복구] <복구 대상 이메일>`, `recovery` 객체 포함)으로 접수
  - 분류 `account-recovery` · 티켓의 회신 이메일(`email`)과 확인·답변 메일 수신 주소는 사용자가 입력한 **회신받을 이메일**, 제목·본문·`recovery.accountEmail`은 복구 대상 계정
  - 접수 확인·관리자 알림 메일을 계정 복구 전용 문구로 발송, 관리자 콘솔에서 구조화된 신청 정보 확인·답변·상태 변경·삭제 가능
- **티켓 조회 & 답변**: 티켓 번호 + 접수 이메일 일치 시에만 조회(불일치 404) → 상태·원문·답변 스레드 표시. `/?no=OC-...#lookup` 링크로 번호 미리 채움
- **관리자 콘솔 `/admin`**: 관리자 토큰 로그인(sessionStorage) → 통계(전체/접수됨/처리 중/답변 완료), 상태·분류 필터, 검색, 티켓 상세(원문·답변·이벤트 로그), 답변 등록(이메일 발송, 상태 자동 `in_progress` 또는 선택), 상태 변경(선택적 메일), 티켓 삭제
- **KO/EN**: 상단 토글 + `detectLang()`(`?lang=` → `localStorage` → `navigator.languages`), FAQ·폼·이메일·약관 모두 이중 언어
- **디자인 & SEO**: OpenCard 다크 모던 스타일, 모바일 390×844 최적화(가로 넘침 0), `robots.txt`, `sitemap.xml`, canonical/hreflang/OG, JSON-LD(`WebSite`·`FAQPage`), `/terms`·`/privacy`(KO/EN), 404

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/health` | 헬스 체크 |
| POST | `/api/tickets` | `{name, email, category, subject, message, lang}` → 티켓 생성 + 메일 발송 |
| POST | `/api/recovery` | `{accountEmail, replyEmail, signupPath, country, services, timing?, lang}` → `account-recovery` 티켓 생성 + 접수 확인·관리자 메일 발송 |
| POST | `/api/tickets/lookup` | `{ticketNo, email}` → 공개 티켓(상태·답변). 불일치/없음 404 |
| GET | `/api/admin/state` | (관리자) 통계 + 티켓 전체 |
| GET | `/api/admin/tickets/:no` | (관리자) 티켓 상세 |
| PATCH | `/api/admin/tickets/:no` | (관리자) `{status?, category?, subject?, notify?}` 상태 변경(선택 메일) |
| POST | `/api/admin/tickets/:no/replies` | (관리자) `{message, notify?, status?}` 답변 등록(+이메일) |
| DELETE | `/api/admin/tickets/:no` | (관리자) 티켓 삭제 |

관리자 API 인증: `Authorization: Bearer <SUPPORT_ADMIN_TOKEN>` 또는 `X-Admin-Token`.

분류 ID: `account` · `account-recovery` · `cloud` · `ai` · `api` · `outage` · `other`. 가입 경로 ID: `one` · `google` · `web_cloud` · `joygonews` · `jega_tv` · `message` · `unknown`. 상태: `open` · `in_progress` · `resolved`.

## 배포

```bash
python3 scripts/build.py
CLOUDFLARE_STATUS_TOKEN="$CLOUDFLARE_STATUS_TOKEN" \
SUPPORT_ADMIN_TOKEN="$SUPPORT_ADMIN_TOKEN" \
RESEND_API_KEY="$RESEND_API_KEY" python3 scripts/deploy.py
```

`deploy.py`는 KV 네임스페이스 확보 → Worker 업로드(바인딩·시크릿 포함) → DNS(`support` AAAA `100::` 프록시) → Worker Route(`support.opencard.uk/*`)를 순서대로 멱등하게 처리합니다.

## 디렉터리

```
src/worker.js        Worker 소스 (라우터·티켓·이메일·관리자 API)
public/index.html    도움말 센터 + 문의 접수 + 티켓 조회 + 계정 복구 탭
public/app.js        프론트엔드 로직 (detectLang, FAQ 검색/필터, 폼, 계정 복구, 상태 연동)
public/faq-data.js   FAQ 38개 문서 데이터 (KO/EN)
public/styles.css    OpenCard 다크 스타일
public/admin.html    관리자 콘솔
public/admin.js      관리자 콘솔 로직
public/terms.html    이용약관 (KO/EN)
public/privacy.html  개인정보처리방침 (KO/EN)
public/legal.js      약관 페이지 언어 전환
public/robots.txt, sitemap.xml, 404.html
scripts/build.py     public/* + src/worker.js → dist/worker.js
scripts/deploy.py    Cloudflare 배포 스크립트
```

## 라이선스

MIT
