/* OpenCard Support — support.opencard.uk front-end */
(function () {
  'use strict';

  var LANG_KEY = 'oc_support_lang';
  var DATA = window.OC_FAQ || { categories: [], items: [] };
  var TICKET_RE = /^OC-\d{6}-[0-9A-F]{4}$/;

  function detectLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q === 'ko' || q === 'en') return q;
      var s = localStorage.getItem(LANG_KEY);
      if (s === 'ko' || s === 'en') return s;
    } catch (e) { /* ignore */ }
    var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
    return /^ko/i.test(langs[0] || '') ? 'ko' : 'en';
  }

  var I18N = {
    ko: {
      docTitle: 'OpenCard Support — 도움말 센터 & 고객지원',
      docTitleRecovery: '계정 복구 — OpenCard Support',
      docTitleAppeal: '계정 정지 항소 — OpenCard Support',
      brandSub: '도움말 센터 · 고객지원',
      navFaq: '도움말', navNew: '문의 접수', navLookup: '문의 조회', navRecovery: '계정 복구', navAppeal: '정지 항소', navStatus: '서비스 상태 ↗',
      heroEyebrow: 'OpenCard Help Center',
      heroTitle: '무엇을 도와드릴까요?',
      heroSub: 'OpenCard 서비스에 대해 궁금한 점을 검색해 보거나, 해결이 안 되면 문의를 접수하세요. 접수한 문의는 티켓 번호로 진행 상황과 답변을 확인할 수 있어요.',
      searchPh: '질문 검색 (예: SSH, 2FA, API 키, 정기점검)',
      clear: '지우기',
      ctaNew: '문의 접수하기', ctaLookup: '내 문의 조회', ctaRecovery: '계정 복구', ctaAppeal: '계정 정지 항소', ctaStatus: '서비스 상태 확인 ↗',
      statusTitle: '실시간 서비스 상태',
      statusChecking: 'status.opencard.uk에서 실시간 상태를 확인하고 있습니다…',
      statusOpen: 'status.opencard.uk 열기 ↗',
      stOperational: '모든 서비스가 정상 작동 중입니다',
      stDegraded: '일부 서비스의 응답이 지연되고 있습니다',
      stOutage: '일부 서비스에 장애가 발생했습니다',
      stMaintenance: '서비스 정기점검이 진행 중입니다',
      stUnavailable: '실시간 상태를 불러오지 못했어요. status.opencard.uk에서 직접 확인해 주세요.',
      stCounts: '정상 {ok} / {total}개 서비스',
      stUpdated: '업데이트 {when}',
      mntNow: '점검 진행 중', mntScheduled: '정기점검 예정',
      topicsTitle: '주제별 도움말', topicsSub: '카테고리를 누르면 아래 도움말이 필터링돼요.',
      faqTitle: '자주 묻는 질문', loading: '불러오는 중…',
      faqAll: '전체',
      faqNTotal: '도움말 {n}개', faqNResults: '검색 결과 {n}개',
      faqEmptyTitle: '검색 결과가 없어요',
      faqEmptyDesc: '다른 검색어로 찾아보시거나, 아래 버튼으로 바로 문의를 접수해 주세요.',
      faqAsk: '이 질문에 대해 문의하기',
      faqSearchPlaceholder: '질문 검색 (예: SSH, 2FA, API 키, 정기점검)',
      newTitle: '문의 접수하기',
      newLead: '아래 내용을 적어 보내 주시면 티켓 번호를 발급해 드려요. 접수 확인 메일과 답변 알림이 입력하신 이메일로 발송됩니다.',
      fName: '이름', fNamePh: '홍길동', fEmail: '이메일', fCategory: '분류', fSubject: '제목',
      fSubjectPh: '문의 제목을 한 줄로 적어 주세요',
      fMessage: '내용',
      fMessagePh: '서비스 이름, 발생 시각, 오류 메시지·스크린샷 등 겪으신 상황을 자세히 적어 주세요. (최소 10자)',
      fMessageHint: '최소 10자 이상 · 자세히 적을수록 빠르게 해결돼요.',
      fSubmit: '문의 접수하기',
      fPrivacyNote: '접수 시 입력하신 이름·이메일은 문의 응대 목적으로만 사용됩니다.',
      sending: '전송 중…',
      successTitle: '문의가 접수되었습니다!',
      successSub: '아래 티켓 번호를 꼭 저장해 두세요. 문의 조회에서 티켓 번호와 이메일로 진행 상황·답변을 확인할 수 있어요.',
      successEmailOk: '입력하신 이메일로 접수 확인 메일을 보냈어요. 받은편지함(스팸함 포함)을 확인해 주세요.',
      successEmailFail: '티켓은 저장되었지만 확인 메일 발송에 실패했어요. 아래 티켓 번호를 저장해 두시고 문의 조회를 이용해 주세요.',
      successLookupBtn: '조회 화면에서 보기',
      copyNo: '번호 복사', copied: '복사됨!',
      errName: '이름을 입력해 주세요.',
      errEmail: '올바른 이메일 주소를 입력해 주세요.',
      errSubject: '제목을 2자 이상 입력해 주세요.',
      errMessage: '내용을 10자 이상 자세히 적어 주세요.',
      errRate: '짧은 시간에 문의가 너무 많이 접수되었어요. 잠시 후 다시 시도해 주세요.',
      errGeneric: '문의 접수 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
      errNetwork: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
      lookupTitle: '문의 조회',
      lookupLead: '접수할 때 받은 티켓 번호와 이메일 주소를 입력하면 진행 상태와 답변을 확인할 수 있어요.',
      lkNo: '티켓 번호', lkEmail: '이메일', lkSubmit: '조회하기',
      lkErrNo: '티켓 번호 형식을 확인해 주세요. (예: OC-261222-A1B2)',
      lkErrEmail: '접수하신 이메일 주소를 입력해 주세요.',
      lkNotFound: '티켓을 찾을 수 없어요. 티켓 번호와 이메일 주소를 다시 확인해 주세요.',
      lkErrGeneric: '조회 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
      lkNoReplies: '아직 등록된 답변이 없습니다. 답변이 등록되면 접수하신 이메일로 알려 드려요.',
      lkUserMsg: '문의 접수', lkSupportMsg: 'OpenCard Support 답변',
      lkSubmitted: '접수', lkUpdated: '최근 업데이트', lkCategory: '분류',
      stOpen: '접수됨', stInProgress: '처리 중', stResolved: '답변 완료',
      footerTerms: '이용약관', footerPrivacy: '개인정보처리방침',
      lookupRecoveryLink: '이메일에 액세스할 수 없나요? 계정 복구 요청하기 →',
      recEyebrow: 'Account Recovery',
      recTitle: '계정 복구',
      recHeroSub: '이메일에 접속할 수 없어 비밀번호를 재설정하지 못하나요? 원래 사용하던 이메일과 계정 정보를 보내 주시면 OpenCard 계정 기록과 대조해 본인 확인 후 복구를 도와드립니다.',
      recGoAccount: 'account.opencard.uk 열기 ↗',
      recBackHome: '도움말 센터로 돌아가기',
      recStepsTitle: '진행 순서',
      recStep1: '아래 본인 확인 정보를 최대한 자세히 적어 보내 주세요.',
      recStep2: '접수되면 티켓 번호와 함께 회신 이메일로 접수 확인을 보내 드려요.',
      recStep3: 'OpenCard 계정 기록(가입 경로·접속 기록·인스턴스 등)과 대조해 본인 확인을 진행해요.',
      recStep4: '확인이 끝나면 회신 이메일로 복구 방법을 안내해 드립니다.',
      recNoticeTitle: '안내',
      recNotice1: '이메일에 접속할 수 있다면 account.opencard.uk의 비밀번호 재설정을 먼저 이용해 주세요.',
      recNotice2: '본인 계정의 복구 목적으로만 요청해 주세요. 타인 계정으로 확인되면 처리되지 않아요.',
      recNotice3: '정확한 정보를 보낼수록 더 빠르게 확인할 수 있어요. 기억나지 않는 항목은 “잘 모르겠음” 또는 “대략적으로” 적어 주세요.',
      recNotice4: '입력하신 정보는 계정 복구 심사 목적으로만 사용됩니다.',
      recFormTitle: '본인 확인 정보 입력',
      recFormLead: '원래 사용하던 이메일과 현재 연락 가능한 회신 이메일을 정확히 적어 주세요. 회신 이메일로 접수 확인과 답변을 보내 드립니다.',
      recAccountEmail: '원래 사용하던 이메일 (복구할 계정)',
      recAccountEmailPh: 'you@example.com',
      recAccountEmailHint: '비밀번호를 잊어버린 OpenCard 계정에 가입할 때 사용한 이메일이에요.',
      recReplyEmail: '회신받을 이메일 (현재 연락 가능한 이메일)',
      recReplyEmailPh: 'reply@example.com',
      recReplyEmailHint: '원래 이메일에 접속할 수 없다면 다른 이메일을 적어 주세요. 접수 확인과 답변이 이 주소로 발송돼요.',
      recPath: '가입한 경로',
      recPathPh: '가입 경로를 선택해 주세요',
      recPathHint: '가장 비슷한 경로를 선택해 주세요. 기억나지 않으면 “잘 모르겠음”을 골라 주세요.',
      recCountry: '주로 사용하는 국가 / 최근 접속 국가',
      recCountryPh: '예: 대한민국',
      recCountryHint: '로그인 기록의 접속 국가와 대조해 본인 확인에 사용해요.',
      recServices: '사용 중인 서비스 · 보유 인스턴스명',
      recServicesPh: '예: OpenCard Web Cloud 인스턴스 my-server, OpenCard Message, AI Studio',
      recServicesHint: 'Web Cloud 인스턴스 이름이 있으면 함께 적어 주세요.',
      recTiming: '대략적인 가입/마지막 로그인 시기 및 추가 설명',
      recOptional: '(선택)',
      recTimingPh: '예: 2026년 12월쯤 가입했고 마지막 로그인은 12월 20일경이에요. …',
      recTimingHint: '기억나는 대로 자유롭게 적어 주세요.',
      recSubmit: '계정 복구 요청 보내기',
      recPrivacyNote: '입력하신 원래 이메일·회신 이메일과 본인 확인 정보는 계정 복구 심사 목적으로만 사용됩니다.',
      recErrAccountEmail: '원래 사용하던 이메일(복구할 계정)을 올바르게 입력해 주세요.',
      recErrReplyEmail: '회신받을 이메일(현재 연락 가능한 이메일)을 올바르게 입력해 주세요.',
      recErrPath: '가입한 경로를 선택해 주세요.',
      recErrCountry: '주로 사용하는 국가 또는 최근 접속 국가를 입력해 주세요.',
      recErrServices: '사용 중인 서비스나 보유 인스턴스명을 2자 이상 적어 주세요.',
      recSuccessTitle: '계정 복구 요청이 접수되었습니다!',
      recSuccessSub: '아래 티켓 번호를 꼭 저장해 두세요. 본인 확인이 끝나면 회신 이메일로 복구 방법을 안내해 드립니다.',
      recSuccessEmailOk: '회신 이메일로 접수 확인 메일을 보냈어요. 받은편지함(스팸함 포함)을 확인해 주세요.',
      recSuccessEmailFail: '요청은 저장되었지만 확인 메일 발송에 실패했어요. 아래 티켓 번호를 저장해 두시고 문의 조회를 이용해 주세요.',
      recSuccessReplyTo: '회신 이메일',
      apEyebrow: 'Account Suspension Appeal',
      apTitle: '계정 정지 항소',
      apHeroSub: '계정이 자동으로 정지되었나요? 정지 사유와 해명, 증거 자료를 갖춰 항소를 제출해 주세요. 접수된 항소는 관리자 검토 후 티켓 번호로 결과를 안내해 드립니다.',
      apGoCloud: 'cloud.opencard.uk 열기 ↗',
      apRulesTitle: '항소 전 꼭 확인하세요',
      apRule1: '정지일로부터 30일 이내에 항소하지 않으면 계정이 자동 삭제 및 영구 차단됩니다.',
      apRule2: '항소 기회는 단 한 번뿐이므로 증거와 사유를 갖춰 신중하게 제출해야 합니다.',
      apRule3: '제출한 항소가 기각될 경우 즉시 영구 차단 처리됩니다.',
      apStepsTitle: '진행 순서',
      apStep1: '정지된 계정 이메일과 정지 사유를 확인해 주세요.',
      apStep2: '동일 IP 접속 경위 등 상세한 해명과 증거 자료를 작성해 주세요.',
      apStep3: '항소는 계정당 단 한 번만 접수할 수 있습니다. 신중하게 제출해 주세요.',
      apStep4: '검토 결과는 접수 확인 메일에 안내된 티켓 번호로 확인할 수 있습니다.',
      apFormTitle: '계정 정지 항소 양식',
      apFormLead: '정지된 계정 이메일과 정지 사유, 상세 해명, 증거 자료를 빠짐없이 입력해 주세요.',
      apAccountEmail: '정지된 계정 이메일',
      apAccountEmailHint: '정지된 OpenCard Web Cloud 계정의 이메일 주소예요.',
      apReason: '정지 사유',
      apExplanation: '상세 해명 / 소명 내용',
      apExplanationPh: '동일 IP 접속 경위, 계정 사용 상황, 정지가 부당하다고 생각하는 이유 등을 자세히 적어 주세요. (최소 10자)',
      apExplanationHint: '최소 10자 이상 · 구체적으로 적을수록 검토에 도움이 됩니다.',
      apEvidenceLinks: '증거 자료 링크',
      apOptional: '(선택)',
      apEvidenceLinksPh: '스크린샷·파일 링크가 있으면 한 줄에 하나씩 적어 주세요. (예: https://...)',
      apEvidenceDetail: '증빙 상세 내역',
      apEvidenceDetailPh: '첨부할 증거의 내용을 글로 자세히 적어 주세요. (예: 로그인 화면 스크린샷의 접속 시각·기기·IP, 해당 시간대 사용 내역 등 · 최소 10자)',
      apEvidenceHint: '최소 10자 이상 · 링크를 첨부할 수 없다면 증빙 내용을 상세히 적어 주세요.',
      apConfirmText: '30일 이내 미항소 시 계정 자동 삭제·영구 차단, 항소 기회는 단 한 번뿐이며, 항소가 기각될 경우 즉시 영구 차단된다는 점을 확인했습니다.',
      apSubmit: '항소 제출하기 (기회 1회)',
      apPrivacyNote: '입력하신 정보는 계정 정지 항소 심사 목적으로만 사용됩니다.',
      apErrAccountEmail: '정지된 계정의 올바른 이메일 주소를 입력해 주세요.',
      apErrReason: '정지 사유를 선택해 주세요.',
      apErrExplanation: '해명/소명 내용을 10자 이상 자세히 적어 주세요.',
      apErrEvidence: '증빙 상세 내역을 10자 이상 적어 주세요.',
      apErrConfirm: '항소 규정을 확인해 주세요. (30일 이내 미항소 시 자동 삭제·영구 차단 / 기회 1회 / 기각 시 즉시 영구 차단)',
      apErrAlready: '이미 이 계정으로 항소가 접수되었어요. 항소 기회는 단 한 번뿐입니다. 기존 티켓 번호',
      apSuccessTitle: '계정 정지 항소가 접수되었습니다!',
      apSuccessSub: '아래 티켓 번호를 꼭 저장해 두세요. 항소 기회는 단 한 번뿐이며, 검토 결과는 티켓 번호로 확인할 수 있습니다.',
      apSuccessEmailOk: '접수 확인 메일을 보냈어요. 받은편지함(스팸함 포함)을 확인해 주세요.',
      apSuccessEmailFail: '항소는 저장되었지만 확인 메일 발송에 실패했어요. 아래 티켓 번호를 저장해 두시고 문의 조회를 이용해 주세요.',
      apSuccessRules: '정지일로부터 30일 이내에 항소하지 않으면 계정이 자동 삭제·영구 차단되며, 제출한 항소가 기각될 경우 즉시 영구 차단됩니다.',
    },
    en: {
      docTitle: 'OpenCard Support — Help Center & Customer Support',
      docTitleRecovery: 'Account Recovery — OpenCard Support',
      docTitleAppeal: 'Account Suspension Appeal — OpenCard Support',
      brandSub: 'Help Center · Support',
      navFaq: 'Help', navNew: 'New ticket', navLookup: 'Track ticket', navRecovery: 'Account Recovery', navAppeal: 'Appeal', navStatus: 'Status ↗',
      heroEyebrow: 'OpenCard Help Center',
      heroTitle: 'How can we help?',
      heroSub: 'Search answers about OpenCard services, or open a support ticket if you still need help. With your ticket number you can follow its status and replies.',
      searchPh: 'Search questions (e.g. SSH, 2FA, API key, maintenance)',
      clear: 'Clear',
      ctaNew: 'Submit a request', ctaLookup: 'Track my ticket', ctaRecovery: 'Account Recovery', ctaStatus: 'Check service status ↗',
      statusTitle: 'Live service status',
      statusChecking: 'Checking live status on status.opencard.uk…',
      statusOpen: 'Open status.opencard.uk ↗',
      stOperational: 'All systems operational',
      stDegraded: 'Some services are experiencing degraded performance',
      stOutage: 'Some services are experiencing an outage',
      stMaintenance: 'Scheduled maintenance is in progress',
      stUnavailable: 'Could not load live status. Please check status.opencard.uk directly.',
      stCounts: '{ok} of {total} services operational',
      stUpdated: 'updated {when}',
      mntNow: 'Maintenance in progress', mntScheduled: 'Scheduled maintenance',
      topicsTitle: 'Browse by topic', topicsSub: 'Pick a category to filter the help articles below.',
      faqTitle: 'Frequently asked questions', loading: 'Loading…', faqAll: 'All',
      faqNTotal: '{n} articles', faqNResults: '{n} results',
      faqEmptyTitle: 'No matches found',
      faqEmptyDesc: 'Try another keyword, or submit a ticket below and we will help you directly.',
      faqAsk: 'Ask about this',
      newTitle: 'Submit a request',
      newLead: 'Fill in the form below and we will issue a ticket number. A confirmation email and any reply notifications go to the address you enter.',
      fName: 'Name', fNamePh: 'Your name', fEmail: 'Email', fCategory: 'Category', fSubject: 'Subject',
      fSubjectPh: 'A one-line summary of your request',
      fMessage: 'Message',
      fMessagePh: 'Tell us the service, time, error messages or screenshots — as much detail as you can. (at least 10 characters)',
      fMessageHint: 'At least 10 characters — more detail gets faster help.',
      fSubmit: 'Submit request',
      fPrivacyNote: 'Your name and email are used only to handle this request.',
      sending: 'Sending…',
      successTitle: 'Your request has been received!',
      successSub: 'Keep the ticket number below. Use it with your email on the ticket lookup page to follow status and replies.',
      successEmailOk: 'A confirmation email is on its way to your inbox (check spam too).',
      successEmailFail: 'The ticket was saved, but the confirmation email could not be sent. Keep the ticket number below and use ticket lookup.',
      successLookupBtn: 'Open in ticket lookup',
      copyNo: 'Copy', copied: 'Copied!',
      errName: 'Please enter your name.',
      errEmail: 'Please enter a valid email address.',
      errSubject: 'Please enter a subject (at least 2 characters).',
      errMessage: 'Please describe your request in at least 10 characters.',
      errRate: 'Too many requests in a short time. Please try again later.',
      errGeneric: 'Something went wrong while submitting. Please try again in a moment.',
      errNetwork: 'Please check your connection and try again.',
      lookupTitle: 'Track your request',
      lookupLead: 'Enter the ticket number and the email address you used when submitting to see the status and replies.',
      lkNo: 'Ticket number', lkEmail: 'Email', lkSubmit: 'Look up',
      lkErrNo: 'Check the ticket number format (e.g. OC-261222-A1B2).',
      lkErrEmail: 'Enter the email address you submitted with.',
      lkNotFound: 'Ticket not found. Please double-check the ticket number and email address.',
      lkErrGeneric: 'Something went wrong while looking up. Please try again in a moment.',
      lkNoReplies: 'No replies yet. We will email you when a reply is posted.',
      lkUserMsg: 'Request submitted', lkSupportMsg: 'OpenCard Support reply',
      lkSubmitted: 'Submitted', lkUpdated: 'Last update', lkCategory: 'Category',
      stOpen: 'Open', stInProgress: 'In Progress', stResolved: 'Resolved',
      footerTerms: 'Terms of Service', footerPrivacy: 'Privacy Policy',
      lookupRecoveryLink: 'Can’t access your email? Request account recovery →',
      recEyebrow: 'Account Recovery',
      recTitle: 'Account Recovery',
      recHeroSub: 'Can’t access your email to reset your password? Send us the email you originally used and a few details about your account. We will compare them with your OpenCard account records, verify ownership, and help you recover your account.',
      recGoAccount: 'Open account.opencard.uk ↗',
      recBackHome: 'Back to Help Center',
      recStepsTitle: 'How it works',
      recStep1: 'Fill in the verification details below as accurately as you can.',
      recStep2: 'Once submitted, you will receive a ticket number and a confirmation at your reply email.',
      recStep3: 'We compare the details with your OpenCard account records (sign-up route, sign-in history, instances, etc.) to verify ownership.',
      recStep4: 'After verification, we will email recovery instructions to your reply email.',
      recNoticeTitle: 'Please note',
      recNotice1: 'If you can access your email, please try the password reset at account.opencard.uk first.',
      recNotice2: 'Use this only to recover your own account. Requests that do not match the account owner cannot be processed.',
      recNotice3: 'More accurate details mean faster verification. If you are unsure, choose “Not sure” or give your best estimate.',
      recNotice4: 'The information you enter is used only to review your account recovery request.',
      recFormTitle: 'Verification details',
      recFormLead: 'Enter the email you originally used for your account and a reply email we can currently reach. Confirmation and replies go to the reply email.',
      recAccountEmail: 'Email you originally used (account to recover)',
      recAccountEmailPh: 'you@example.com',
      recAccountEmailHint: 'The email address you signed up with for the OpenCard account you cannot access.',
      recReplyEmail: 'Reply email (where we can currently reach you)',
      recReplyEmailPh: 'reply@example.com',
      recReplyEmailHint: 'If you cannot access the original email, enter another address. Confirmation and replies will be sent here.',
      recPath: 'How did you sign up?',
      recPathPh: 'Select a sign-up route',
      recPathHint: 'Choose the closest option. Pick “Not sure” if you do not remember.',
      recCountry: 'Main country / recent sign-in country',
      recCountryPh: 'e.g. South Korea',
      recCountryHint: 'Used to cross-check the sign-in country in your login history.',
      recServices: 'Services in use · instance name(s)',
      recServicesPh: 'e.g. OpenCard Web Cloud instance my-server, OpenCard Message, AI Studio',
      recServicesHint: 'If you have a Web Cloud instance, include its name.',
      recTiming: 'Approximate sign-up / last sign-in time and additional details',
      recOptional: '(optional)',
      recTimingPh: 'e.g. Signed up around December 2026, last signed in around Dec 20…',
      recTimingHint: 'Share anything else you remember.',
      recSubmit: 'Send account recovery request',
      recPrivacyNote: 'The original email, reply email and verification details you enter are used only to review this recovery request.',
      recErrAccountEmail: 'Enter a valid email for the account you want to recover.',
      recErrReplyEmail: 'Enter a valid reply email we can currently reach.',
      recErrPath: 'Select how you signed up.',
      recErrCountry: 'Enter your main country or recent sign-in country.',
      recErrServices: 'List the services or instance name(s) you use (at least 2 characters).',
      recSuccessTitle: 'Your account recovery request has been received!',
      recSuccessSub: 'Keep the ticket number below. Once ownership is verified, we will send recovery instructions to your reply email.',
      recSuccessEmailOk: 'A confirmation email has been sent to your reply email. Check your inbox and spam folder.',
      recSuccessEmailFail: 'The request was saved, but the confirmation email could not be sent. Keep the ticket number below and use ticket lookup.',
      recSuccessReplyTo: 'Reply email',
      apEyebrow: 'Account Suspension Appeal',
      apTitle: 'Account Suspension Appeal',
      apHeroSub: 'Was your account automatically suspended? Submit an appeal with the suspension reason, your explanation and evidence. We will review it and reply under your ticket number.',
      apGoCloud: 'Open cloud.opencard.uk ↗',
      apRulesTitle: 'Read before you appeal',
      apRule1: 'If you do not appeal within 30 days from the suspension date, the account will be automatically deleted and permanently blocked.',
      apRule2: 'You have only ONE appeal chance — submit carefully with evidence and reasons.',
      apRule3: 'If your appeal is rejected, the account is permanently blocked immediately.',
      apStepsTitle: 'How it works',
      apStep1: 'Check the suspended account email and the suspension reason.',
      apStep2: 'Write a detailed explanation (e.g. why multiple accounts shared the same IP) and evidence.',
      apStep3: 'Only one appeal per account is allowed. Submit carefully.',
      apStep4: 'The review result is available under the ticket number in your confirmation email.',
      apFormTitle: 'Account suspension appeal form',
      apFormLead: 'Enter the suspended account email, suspension reason, detailed explanation and evidence.',
      apAccountEmail: 'Suspended account email',
      apAccountEmailHint: 'The email address of the suspended OpenCard Web Cloud account.',
      apReason: 'Suspension reason',
      apExplanation: 'Detailed explanation',
      apExplanationPh: 'Explain in detail — e.g. why accounts shared the same IP, how you use the account, why you believe the suspension is unjustified. (at least 10 characters)',
      apExplanationHint: 'At least 10 characters — more detail helps the review.',
      apEvidenceLinks: 'Evidence links',
      apOptional: '(optional)',
      apEvidenceLinksPh: 'Paste links to screenshots/files, one per line. (e.g. https://...)',
      apEvidenceDetail: 'Evidence details',
      apEvidenceDetailPh: 'Describe your evidence in detail. (e.g. time, device and IP shown in a login screenshot, usage during that time · at least 10 characters)',
      apEvidenceHint: 'At least 10 characters — if you cannot attach links, describe the evidence in detail.',
      apConfirmText: 'I understand that without an appeal within 30 days the account is automatically deleted and permanently blocked, that I have only ONE appeal chance, and that a rejected appeal results in an immediate permanent block.',
      apSubmit: 'Submit appeal (one chance only)',
      apPrivacyNote: 'The information you enter is used only to review this suspension appeal.',
      apErrAccountEmail: 'Enter the valid email of the suspended account.',
      apErrReason: 'Select the suspension reason.',
      apErrExplanation: 'Write at least 10 characters of explanation.',
      apErrEvidence: 'Write at least 10 characters of evidence details.',
      apErrConfirm: 'Please confirm the appeal rules. (auto-deletion & permanent block if no appeal within 30 days / one chance only / immediate permanent block if rejected)',
      apErrAlready: 'An appeal for this account has already been submitted. You only have one appeal chance. Existing ticket number',
      apSuccessTitle: 'Your suspension appeal has been received!',
      apSuccessSub: 'Keep the ticket number below. You have only one appeal chance, and the result is available under this ticket number.',
      apSuccessEmailOk: 'A confirmation email has been sent. Check your inbox and spam folder.',
      apSuccessEmailFail: 'The appeal was saved, but the confirmation email could not be sent. Keep the ticket number below and use ticket lookup.',
      apSuccessRules: 'If you do not appeal within 30 days from the suspension date, the account is automatically deleted and permanently blocked; if your appeal is rejected, the account is permanently blocked immediately.',
    },
  };

  var lang = detectLang();
  var curCat = 'all';
  var curQuery = '';
  var openSet = {};

  function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.ko[key] || ''; }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtKst(iso, shortOpt) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).reduce(function (a, p) { a[p.type] = p.value; return a; }, {});
    if (shortOpt) return lang === 'ko' ? (Number(f.month) + '월 ' + Number(f.day) + '일 ' + f.hour + ':' + f.minute) : (Number(f.month) + '/' + Number(f.day) + ' ' + f.hour + ':' + f.minute);
    return lang === 'ko' ? (f.year + '. ' + Number(f.month) + '. ' + Number(f.day) + '. ' + f.hour + ':' + f.minute + ' KST') : (f.hour + ':' + f.minute + ', ' + Number(f.month) + '/' + Number(f.day) + '/' + f.year + ' KST');
  }
  function catById(id) {
    for (var i = 0; i < DATA.categories.length; i++) if (DATA.categories[i].id === id) return DATA.categories[i];
    if (id === 'account-recovery') return { id: id, name: '계정 복구 · 본인 확인', nameEn: 'Account Recovery · Verification' };
    if (id === 'appeal') return { id: id, name: '계정 정지 항소 · 이의신청', nameEn: 'Account Suspension Appeal' };
    return { id: id, name: id, nameEn: id };
  }
  function catName(id) { var c = catById(id); return lang === 'en' ? (c.nameEn || c.name) : c.name; }
  function catDesc(id) { var c = catById(id); return lang === 'en' ? (c.descEn || c.desc || '') : (c.desc || ''); }
  function itemQ(it) { return (it.q && (it.q[lang] || it.q.ko)) || ''; }
  function itemA(it) { return (it.a && (it.a[lang] || it.a.ko)) || []; }
  function statusKey(st) { return ({ open: 'stOpen', in_progress: 'stInProgress', resolved: 'stResolved' })[st] || 'stOpen'; }
  function statusBadgeCls(st) { return ({ open: 'info', in_progress: 'warn', resolved: 'ok' })[st] || 'neutral'; }

  var CAT_ICONS = {
    account: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a5 5 0 0 1-.8-9.9A6.5 6.5 0 0 1 19 9.5 4.5 4.5 0 0 1 18 18z"/></svg>',
    ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.2"/></svg>',
    api: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="3.5"/><path d="m10 13 8.5-8.5M14 6l4 4M17 3l4 4"/></svg>',
    status: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h4l2.5-6 5 12 2.5-6h6"/></svg>',
    other: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.2 9.2a2.9 2.9 0 1 1 4.2 2.5c-.9.5-1.4 1-1.4 2"/><path d="M12 17.2h.01"/></svg>',
  };

  var RECOVERY_PATHS = [
    { id: 'one', ko: 'OpenCard One 직접 가입', en: 'Signed up directly on OpenCard One' },
    { id: 'google', ko: 'Google 로그인', en: 'Google sign-in' },
    { id: 'web_cloud', ko: '기존 OpenCard Web Cloud', en: 'Legacy OpenCard Web Cloud' },
    { id: 'joygonews', ko: '기존 조이고뉴스 2', en: 'Legacy JoyGoNews 2' },
    { id: 'jega_tv', ko: '기존 JEGA TV', en: 'Legacy JEGA TV' },
    { id: 'message', ko: '기존 OpenCard Message', en: 'Legacy OpenCard Message' },
    { id: 'unknown', ko: '잘 모르겠음', en: 'Not sure' },
  ];

  var APPEAL_REASONS = [
    { id: 'ip_multi_account', ko: '다중 계정 동일 IP 감지 (ip_multi_account)', en: 'Multiple accounts on the same IP (ip_multi_account)' },
    { id: 'traffic_suspend', ko: '트래픽·리소스 자동 모니터링에 의한 자동 중지 (traffic_suspend)', en: 'Automatic suspension by traffic/resource monitoring (traffic_suspend)' },
    { id: 'abuse_proxy', ko: '프록시·VPN 등 이용약관 위반 (abuse_proxy)', en: 'Proxy/VPN or other Terms violation (abuse_proxy)' },
    { id: 'disposable_email', ko: '일회용 이메일 미변경 (disposable_email)', en: 'Disposable email not updated (disposable_email)' },
    { id: 'other', ko: '기타', en: 'Other' },
  ];

  function buildAppealReasonSelect(pref) {
    var sel = $('apReason');
    if (!sel) return;
    var prev = (pref !== undefined && pref !== null && pref !== '') ? pref : sel.value;
    sel.innerHTML = '';
    APPEAL_REASONS.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p.id;
      o.textContent = lang === 'en' ? p.en : p.ko;
      sel.appendChild(o);
    });
    if (prev && APPEAL_REASONS.some(function (x) { return x.id === prev; })) sel.value = prev;
  }

  var COUNTRY_SUGGESTIONS = {
    ko: ['대한민국', '미국', '영국', '일본', '캐나다', '호주', '중국', '대만', '홍콩', '독일', '프랑스', '싱가포르', '인도', '베트남', '필리핀', '태국', '인도네시아', '말레이시아', '브라질', '멕시코', '스페인', '이탈리아', '네덜란드', '스웨덴', '폴란드', '러시아', '아랍에미리트', '뉴질랜드', '아일랜드', '스위스'],
    en: ['South Korea', 'United States', 'United Kingdom', 'Japan', 'Canada', 'Australia', 'China', 'Taiwan', 'Hong Kong', 'Germany', 'France', 'Singapore', 'India', 'Vietnam', 'Philippines', 'Thailand', 'Indonesia', 'Malaysia', 'Brazil', 'Mexico', 'Spain', 'Italy', 'Netherlands', 'Sweden', 'Poland', 'Russia', 'United Arab Emirates', 'New Zealand', 'Ireland', 'Switzerland'],
  };

  /* ---------- Search index ---------- */
  function buildIndex() {
    DATA.items.forEach(function (it) {
      var parts = [(it.q && it.q.ko) || '', (it.q && it.q.en) || ''];
      ['ko', 'en'].forEach(function (l) {
        var blocks = (it.a && it.a[l]) || [];
        blocks.forEach(function (b) {
          if (typeof b === 'string') parts.push(b);
          else if (b.ul) parts.push(b.ul.join(' '));
          else if (b.code) parts.push(b.code);
          else if (b.note) parts.push(b.note);
        });
      });
      (it.links || []).forEach(function (l) { parts.push((l.label && l.label.ko) || '', (l.label && l.label.en) || ''); });
      it._txt = parts.join(' ').toLowerCase();
    });
  }

  function tokensOf(q) {
    var s = String(q || '').trim().toLowerCase();
    return s ? s.split(/\s+/).filter(Boolean) : [];
  }

  function filteredItems() {
    var tokens = tokensOf(curQuery);
    return DATA.items.filter(function (it) {
      if (curCat !== 'all' && it.cat !== curCat) return false;
      if (!tokens.length) return true;
      for (var i = 0; i < tokens.length; i++) if (it._txt.indexOf(tokens[i]) < 0) return false;
      return true;
    });
  }

  /* ---------- Rendering helpers ---------- */
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function appendHighlighted(el, text, tokens) {
    text = String(text == null ? '' : text);
    if (!tokens || !tokens.length) { el.appendChild(document.createTextNode(text)); return; }
    var re = new RegExp('(' + tokens.map(escRe).join('|') + ')', 'ig');
    var parts = text.split(re);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      if (i % 2 === 1) {
        var m = document.createElement('mark');
        m.className = 'hl';
        m.textContent = p;
        el.appendChild(m);
      } else {
        el.appendChild(document.createTextNode(p));
      }
    }
  }

  function renderBlocks(container, blocks, tokens) {
    (blocks || []).forEach(function (b) {
      if (typeof b === 'string') {
        var p = document.createElement('p');
        appendHighlighted(p, b, tokens);
        container.appendChild(p);
      } else if (b && b.ul) {
        var ul = document.createElement('ul');
        b.ul.forEach(function (li) {
          var x = document.createElement('li');
          appendHighlighted(x, li, tokens);
          ul.appendChild(x);
        });
        container.appendChild(ul);
      } else if (b && b.code) {
        var pre = document.createElement('pre');
        pre.className = 'code-block';
        pre.textContent = b.code;
        container.appendChild(pre);
      } else if (b && b.note) {
        var n = document.createElement('div');
        n.className = 'faq-note';
        appendHighlighted(n, b.note, tokens);
        container.appendChild(n);
      }
    });
  }

  function renderTiles() {
    var box = $('tiles');
    if (!box) return;
    box.innerHTML = '';
    DATA.categories.forEach(function (c) {
      var count = DATA.items.filter(function (it) { return it.cat === c.id; }).length;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile';
      b.setAttribute('data-cat', c.id);
      b.innerHTML = '<span class="tile-icon c-' + esc(c.id) + '" aria-hidden="true">' + (CAT_ICONS[c.id] || CAT_ICONS.other) + '</span>' +
        '<span class="tile-text"><strong>' + esc(lang === 'en' ? (c.nameEn || c.name) : c.name) + '</strong><span>' + esc(lang === 'en' ? (c.descEn || c.desc || '') : (c.desc || '')) + '</span></span>' +
        '<span class="tile-count">' + count + '</span>';
      b.addEventListener('click', function () {
        curCat = c.id;
        renderChips();
        renderFaq();
        var faqEl = $('faq');
        if (faqEl && faqEl.scrollIntoView) faqEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      box.appendChild(b);
    });
  }

  function renderChips() {
    var box = $('faqChips');
    if (!box) return;
    box.innerHTML = '';
    var allCount = DATA.items.length;
    var all = document.createElement('button');
    all.type = 'button';
    all.className = 'chip';
    all.setAttribute('data-cat', 'all');
    all.setAttribute('aria-pressed', curCat === 'all' ? 'true' : 'false');
    all.innerHTML = esc(t('faqAll')) + ' <span class="cnt">' + allCount + '</span>';
    all.addEventListener('click', function () { curCat = 'all'; renderChips(); renderFaq(); });
    box.appendChild(all);
    DATA.categories.forEach(function (c) {
      var count = DATA.items.filter(function (it) { return it.cat === c.id; }).length;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-cat', c.id);
      b.setAttribute('aria-pressed', curCat === c.id ? 'true' : 'false');
      b.innerHTML = esc(lang === 'en' ? (c.nameEn || c.name) : c.name) + ' <span class="cnt">' + count + '</span>';
      b.addEventListener('click', function () { curCat = c.id; renderChips(); renderFaq(); });
      box.appendChild(b);
    });
  }

  function renderFaq() {
    var list = filteredItems();
    var tokens = tokensOf(curQuery);
    var listEl = $('faqList');
    if (!listEl) return;
    var countEl = $('faqCount');
    if (countEl) {
      countEl.textContent = (curQuery || curCat !== 'all')
        ? t('faqNResults').replace('{n}', list.length)
        : t('faqNTotal').replace('{n}', list.length);
    }
    listEl.innerHTML = '';
    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'card faq-empty';
      empty.innerHTML = '<strong style="display:block;color:var(--text);font-size:15px;margin-bottom:4px">' + esc(t('faqEmptyTitle')) + '</strong>' +
        '<span>' + esc(t('faqEmptyDesc')) + '</span><br><a class="btn primary" href="#new">' + esc(t('ctaNew')) + '</a>';
      listEl.appendChild(empty);
      return;
    }
    list.forEach(function (it) {
      var det = document.createElement('details');
      det.className = 'faq-item';
      det.id = 'faq-' + it.id;
      det.setAttribute('data-id', it.id);
      if (openSet[it.id]) det.open = true;
      var sum = document.createElement('summary');
      var qm = document.createElement('span');
      qm.className = 'faq-qmark';
      qm.textContent = 'Q';
      var q = document.createElement('span');
      q.className = 'faq-q';
      appendHighlighted(q, itemQ(it), tokens);
      var tag = document.createElement('span');
      tag.className = 'faq-cat-tag';
      tag.textContent = catName(it.cat);
      var chev = document.createElement('span');
      chev.className = 'faq-chev';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '▾';
      sum.appendChild(qm); sum.appendChild(q); sum.appendChild(tag); sum.appendChild(chev);
      var ans = document.createElement('div');
      ans.className = 'faq-a';
      renderBlocks(ans, itemA(it), tokens);
      if (it.links && it.links.length) {
        var lw = document.createElement('div');
        lw.className = 'faq-links';
        it.links.forEach(function (l) {
          var a = document.createElement('a');
          a.className = 'faq-link';
          a.href = l.href;
          var label = (l.label && (l.label[lang] || l.label.ko)) || l.href;
          var ext = /^https?:/i.test(l.href);
          a.textContent = label + (ext ? ' ↗' : '');
          if (ext) { a.target = '_blank'; a.rel = 'noopener'; }
          lw.appendChild(a);
        });
        ans.appendChild(lw);
      }
      det.appendChild(sum);
      det.appendChild(ans);
      det.addEventListener('toggle', function () {
        if (det.open) openSet[it.id] = true; else delete openSet[it.id];
      });
      listEl.appendChild(det);
    });
  }

  function buildCategorySelect() {
    var sel = $('tfCategory');
    if (!sel) return;
    var prev = sel.value || 'other';
    sel.innerHTML = '';
    DATA.categories.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.id;
      o.textContent = lang === 'en' ? (c.nameEn || c.name) : c.name;
      sel.appendChild(o);
    });
    if (prev) {
      var found = false;
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === prev) found = true;
      sel.value = found ? prev : (sel.options.length ? sel.options[0].value : '');
    }
  }

  function buildRecoveryPathSelect() {
    var sel = $('recPath');
    if (!sel) return;
    var prev = sel.value;
    sel.innerHTML = '';
    var ph = document.createElement('option');
    ph.value = '';
    ph.textContent = t('recPathPh');
    sel.appendChild(ph);
    RECOVERY_PATHS.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p.id;
      o.textContent = lang === 'en' ? p.en : p.ko;
      sel.appendChild(o);
    });
    sel.value = prev || '';
  }

  function buildCountryList() {
    var dl = $('recCountryList');
    if (!dl) return;
    dl.innerHTML = '';
    (COUNTRY_SUGGESTIONS[lang] || COUNTRY_SUGGESTIONS.ko).forEach(function (c) {
      var o = document.createElement('option');
      o.value = c;
      dl.appendChild(o);
    });
  }

  /* ---------- Tabs / views (Home, Account Recovery & Suspension Appeal) ---------- */
  var currentView = 'home';

  function updateDocTitle() {
    document.title = currentView === 'recovery' ? t('docTitleRecovery') : (currentView === 'appeal' ? t('docTitleAppeal') : t('docTitle'));
  }

  function updateViewUI() {
    var rec = currentView === 'recovery';
    var ap = currentView === 'appeal';
    if (rec) document.documentElement.setAttribute('data-tab', 'recovery');
    else if (ap) document.documentElement.setAttribute('data-tab', 'appeal');
    else document.documentElement.removeAttribute('data-tab');
    document.querySelectorAll('.topnav-link[data-nav-primary]').forEach(function (a) {
      var primary = a.getAttribute('data-nav-primary');
      if ((primary === 'recovery' && rec) || (primary === 'appeal' && ap) || (primary === 'home' && !rec && !ap)) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    updateDocTitle();
  }

  function buildViewUrl(view, hash) {
    var params = new URLSearchParams(location.search);
    var langParam = params.get('lang');
    var emailParam = params.get('email');
    var reasonParam = params.get('reason');
    var q = new URLSearchParams();
    if (langParam === 'ko' || langParam === 'en') q.set('lang', langParam);
    if (view === 'recovery') {
      q.set('tab', 'recovery');
      if (emailParam) q.set('email', emailParam);
    } else if (view === 'appeal') {
      q.set('tab', 'appeal');
      if (emailParam) q.set('email', emailParam);
      if (reasonParam) q.set('reason', reasonParam);
    }
    var qs = q.toString();
    var url = location.pathname + (qs ? '?' + qs : '');
    if (hash) url += '#' + hash;
    return url;
  }

  function showView(view, opts) {
    opts = opts || {};
    currentView = (view === 'recovery' || view === 'appeal') ? view : 'home';
    updateViewUI();
    if (opts.push !== false) {
      try { history.pushState({ view: currentView }, '', buildViewUrl(currentView, opts.hash || '')); } catch (e) { /* ignore */ }
    }
    if (currentView === 'recovery' || currentView === 'appeal') {
      window.scrollTo({ top: 0, behavior: opts.smooth ? 'smooth' : 'auto' });
    } else if (opts.scrollTo) {
      var el = $(opts.scrollTo);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: opts.smooth ? 'smooth' : 'auto', block: 'start' });
    }
  }

  /* ---------- Live status strip (status.opencard.uk) ---------- */
  var STATUS_KEYS = {
    operational: { cls: 'ok', key: 'stOperational' },
    degraded: { cls: 'warn', key: 'stDegraded' },
    outage: { cls: 'bad', key: 'stOutage' },
    maintenance: { cls: 'maint', key: 'stMaintenance' },
  };

  function loadStatus() {
    var lineEl = $('statusLine');
    var orbEl = $('statusOrb');
    if (!lineEl || !orbEl || !window.fetch) return;
    fetch('https://status.opencard.uk/api/status', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.overall) throw new Error('bad payload');
        var m = STATUS_KEYS[d.overall] || STATUS_KEYS.operational;
        orbEl.className = 'status-orb ' + m.cls;
        var counts = d.counts || {};
        var line = t(m.key) + ' · ' + t('stCounts').replace('{ok}', counts.operational || 0).replace('{total}', counts.total || 0);
        if (d.updatedAt) line += ' · ' + t('stUpdated').replace('{when}', fmtKst(d.updatedAt, true));
        lineEl.textContent = line;
        var mini = $('maintMini');
        if (mini) {
          var mnts = (d.maintenances || []).filter(function (x) { return x.phase === 'in_progress' || x.phase === 'scheduled'; });
          if (mnts.length) {
            var m0 = mnts[0];
            mini.classList.remove('hidden');
            mini.innerHTML = '<span class="badge maint">' + esc(m0.phase === 'in_progress' ? t('mntNow') : t('mntScheduled')) + '</span>' +
              '<span>' + esc(lang === 'en' ? (m0.titleEn || m0.title) : m0.title) + '</span>' +
              '<span class="when">' + esc(fmtKst(m0.startAt, true) + ' ~ ' + fmtKst(m0.endAt, true)) + '</span>';
          } else {
            mini.classList.add('hidden');
            mini.innerHTML = '';
          }
        }
      })
      .catch(function () {
        orbEl.className = 'status-orb unknown';
        lineEl.textContent = t('stUnavailable');
      });
  }

  /* ---------- Form helpers ---------- */
  function showMsg(id, text, ok) {
    var el = $(id);
    if (!el) return;
    el.textContent = text || '';
    el.className = 'form-msg' + (text ? (ok ? ' ok' : ' err') : '');
  }

  function setLoading(btnId, on) {
    var b = $(btnId);
    if (!b) return;
    b.disabled = !!on;
    if (on) b.classList.add('loading'); else b.classList.remove('loading');
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = t('copied');
      setTimeout(function () { btn.textContent = old; }, 1500);
    }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done();
      } catch (e) { /* ignore */ }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }

  function statusBadge(st) {
    return '<span class="badge ' + statusBadgeCls(st) + '">' + esc(t(statusKey(st))) + '</span>';
  }

  function renderTicketPublic(ticket, container) {
    container.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'ticket-box';
    var head = '<div class="ticket-head"><span class="ticket-no">' + esc(ticket.no) + '</span>' +
      '<button type="button" class="copy-btn" data-copy="' + esc(ticket.no) + '">' + esc(t('copyNo')) + '</button>' +
      '<span class="spacer"></span>' + statusBadge(ticket.status) +
      '<span class="badge neutral">' + esc(catName(ticket.category)) + '</span></div>';
    var subject = '<div class="ticket-subject">' + esc(ticket.subject) + '</div>';
    var meta = '<div class="ticket-meta"><span>' + esc(t('lkSubmitted')) + ' ' + esc(fmtKst(ticket.createdAt)) + '</span>' +
      '<span>' + esc(t('lkUpdated')) + ' ' + esc(fmtKst(ticket.updatedAt)) + '</span></div>';
    box.innerHTML = head + subject + meta;

    var thread = document.createElement('div');
    thread.className = 'thread';
    var m1 = document.createElement('div');
    m1.className = 'msg user';
    m1.innerHTML = '<div class="msg-head"><span class="who">' + esc(t('lkUserMsg')) + '</span><span class="when">' + esc(fmtKst(ticket.createdAt)) + '</span></div>';
    var b1 = document.createElement('div');
    b1.className = 'msg-body';
    b1.textContent = ticket.message || '';
    m1.appendChild(b1);
    thread.appendChild(m1);

    (ticket.replies || []).forEach(function (r) {
      var m = document.createElement('div');
      m.className = 'msg support';
      m.innerHTML = '<div class="msg-head"><span class="who">' + esc(t('lkSupportMsg')) + '</span><span class="when">' + esc(fmtKst(r.at)) + '</span></div>';
      var b = document.createElement('div');
      b.className = 'msg-body';
      b.textContent = r.message || '';
      m.appendChild(b);
      thread.appendChild(m);
    });
    if (!(ticket.replies || []).length) {
      var note = document.createElement('div');
      note.className = 'ticket-note';
      note.textContent = t('lkNoReplies');
      box.appendChild(note);
    }
    box.appendChild(thread);
    container.appendChild(box);
  }

  function renderTicketSuccess(ticket, emailInfo, container) {
    container.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'ticket-box success';
    box.innerHTML =
      '<div class="ticket-head"><span class="badge ok">' + esc(t('stOpen')) + '</span><span class="ticket-no">' + esc(ticket.no) + '</span>' +
      '<button type="button" class="copy-btn" data-copy="' + esc(ticket.no) + '">' + esc(t('copyNo')) + '</button></div>' +
      '<div style="font-size:16px;font-weight:800;letter-spacing:-0.02em;margin:2px 0 4px">' + esc(t('successTitle')) + '</div>' +
      '<p class="ticket-note" style="margin:0 0 6px">' + esc(t('successSub')) + '</p>' +
      '<p class="ticket-note" style="margin:0 0 10px;color:' + (emailInfo && emailInfo.confirmation ? '#86efac' : '#fcd34d') + '">' +
      esc(emailInfo && emailInfo.confirmation ? t('successEmailOk') : t('successEmailFail')) + '</p>' +
      '<div class="ticket-meta"><span>' + esc(catName(ticket.category)) + '</span><span>' + esc(ticket.subject) + '</span></div>' +
      '<div style="margin-top:12px"><button type="button" class="btn" id="goLookupBtn">' + esc(t('successLookupBtn')) + '</button></div>';
    container.appendChild(box);
    var go = $('goLookupBtn');
    if (go) go.addEventListener('click', function () {
      $('lkNo').value = ticket.no;
      if (!$('lkEmail').value && $('tfEmail').value) $('lkEmail').value = $('tfEmail').value.trim();
      doLookup();
      var lk = $('lookup');
      if (lk && lk.scrollIntoView) lk.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ---------- Ticket form ---------- */
  var tfForm = $('ticketForm');
  if (tfForm) {
    tfForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var payload = {
        name: $('tfName').value.trim(),
        email: $('tfEmail').value.trim(),
        category: $('tfCategory').value,
        subject: $('tfSubject').value.trim(),
        message: $('tfMessage').value.trim(),
        website: $('tfWebsite').value,
        lang: lang,
      };
      if (!payload.name) { showMsg('tfMsg', t('errName'), false); $('tfName').focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) { showMsg('tfMsg', t('errEmail'), false); $('tfEmail').focus(); return; }
      if (payload.subject.length < 2) { showMsg('tfMsg', t('errSubject'), false); $('tfSubject').focus(); return; }
      if (payload.message.length < 10) { showMsg('tfMsg', t('errMessage'), false); $('tfMessage').focus(); return; }
      showMsg('tfMsg', '', true);
      setLoading('tfSubmit', true);
      fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
      }).then(function (res) {
        setLoading('tfSubmit', false);
        if (res.j && res.j.ok) {
          renderTicketSuccess(res.j.ticket, res.j.email, $('tfResult'));
          $('tfSubject').value = '';
          $('tfMessage').value = '';
          updateMsgCount();
          showMsg('tfMsg', '', true);
          if ($('tfResult').scrollIntoView) $('tfResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          var code = res.j && res.j.code;
          var map = { invalid_email: 'errEmail', name_required: 'errName', subject_required: 'errSubject', message_too_short: 'errMessage', rate_limited: 'errRate' };
          showMsg('tfMsg', t(map[code] || 'errGeneric'), false);
        }
      }).catch(function () {
        setLoading('tfSubmit', false);
        showMsg('tfMsg', t('errNetwork'), false);
      });
    });
  }

  var tfMessage = $('tfMessage');
  function updateMsgCount() {
    var el = $('msgCount');
    if (el && tfMessage) el.textContent = String(tfMessage.value.length);
  }
  if (tfMessage) {
    tfMessage.addEventListener('input', updateMsgCount);
    updateMsgCount();
  }

  /* ---------- Ticket lookup ---------- */
  function doLookup() {
    var no = ($('lkNo').value || '').trim().toUpperCase().replace(/^#/, '');
    var email = ($('lkEmail').value || '').trim();
    if (!TICKET_RE.test(no)) { showMsg('lkMsg', t('lkErrNo'), false); $('lkNo').focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { showMsg('lkMsg', t('lkErrEmail'), false); $('lkEmail').focus(); return; }
    $('lkNo').value = no;
    showMsg('lkMsg', '', true);
    $('lkResult').innerHTML = '';
    setLoading('lkSubmit', true);
    fetch('/api/tickets/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketNo: no, email: email }),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
    }).then(function (res) {
      setLoading('lkSubmit', false);
      if (res.j && res.j.ok) {
        renderTicketPublic(res.j.ticket, $('lkResult'));
      } else if (res.status === 404) {
        showMsg('lkMsg', t('lkNotFound'), false);
      } else {
        var code = res.j && res.j.code;
        var map = { invalid_ticket: 'lkErrNo', invalid_email: 'lkErrEmail' };
        showMsg('lkMsg', t(map[code] || 'lkErrGeneric'), false);
      }
    }).catch(function () {
      setLoading('lkSubmit', false);
      showMsg('lkMsg', t('errNetwork'), false);
    });
  }
  var lkForm = $('lookupForm');
  if (lkForm) {
    lkForm.addEventListener('submit', function (ev) { ev.preventDefault(); doLookup(); });
  }

  /* ---------- Account recovery form ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var recTimingEl = $('recTiming');
  function updateRecTimingCount() {
    var el = $('recTimingCount');
    if (el && recTimingEl) el.textContent = String(recTimingEl.value.length);
  }
  if (recTimingEl) recTimingEl.addEventListener('input', updateRecTimingCount);

  function renderRecoverySuccess(ticket, emailInfo, replyEmail, container) {
    container.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'ticket-box success';
    box.innerHTML =
      '<div class="ticket-head"><span class="badge ok">' + esc(t('stOpen')) + '</span><span class="ticket-no">' + esc(ticket.no) + '</span>' +
      '<button type="button" class="copy-btn" data-copy="' + esc(ticket.no) + '">' + esc(t('copyNo')) + '</button></div>' +
      '<div style="font-size:16px;font-weight:800;letter-spacing:-0.02em;margin:2px 0 4px">' + esc(t('recSuccessTitle')) + '</div>' +
      '<p class="ticket-note" style="margin:0 0 6px">' + esc(t('recSuccessSub')) + '</p>' +
      '<p class="ticket-note" style="margin:0 0 4px;color:' + (emailInfo && emailInfo.confirmation ? '#86efac' : '#fcd34d') + '">' +
      esc(emailInfo && emailInfo.confirmation ? t('recSuccessEmailOk') : t('recSuccessEmailFail')) + '</p>' +
      '<p class="ticket-note" style="margin:0 0 8px">' + esc(t('recSuccessReplyTo')) + ': <b>' + esc(replyEmail) + '</b></p>' +
      '<div class="ticket-meta"><span>' + esc(catName(ticket.category)) + '</span><span>' + esc(ticket.subject) + '</span></div>' +
      '<div style="margin-top:12px"><button type="button" class="btn" id="recGoLookupBtn">' + esc(t('successLookupBtn')) + '</button></div>';
    container.appendChild(box);
    var go = $('recGoLookupBtn');
    if (go) go.addEventListener('click', function () {
      $('lkNo').value = ticket.no;
      $('lkEmail').value = replyEmail || '';
      showView('home', { push: true, hash: 'lookup', scrollTo: 'lookup' });
      doLookup();
    });
  }

  var recForm = $('recoveryForm');
  if (recForm) {
    recForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var payload = {
        accountEmail: ($('recAccountEmail').value || '').trim(),
        replyEmail: ($('recReplyEmail').value || '').trim(),
        signupPath: $('recPath').value,
        country: ($('recCountry').value || '').trim(),
        services: ($('recServices').value || '').trim(),
        timing: ($('recTiming').value || '').trim(),
        website: $('recWebsite').value,
        lang: lang,
      };
      if (!EMAIL_RE.test(payload.accountEmail)) { showMsg('recMsg', t('recErrAccountEmail'), false); $('recAccountEmail').focus(); return; }
      if (!EMAIL_RE.test(payload.replyEmail)) { showMsg('recMsg', t('recErrReplyEmail'), false); $('recReplyEmail').focus(); return; }
      if (!payload.signupPath) { showMsg('recMsg', t('recErrPath'), false); $('recPath').focus(); return; }
      if (payload.country.length < 2) { showMsg('recMsg', t('recErrCountry'), false); $('recCountry').focus(); return; }
      if (payload.services.length < 2) { showMsg('recMsg', t('recErrServices'), false); $('recServices').focus(); return; }
      showMsg('recMsg', '', true);
      $('recResult').innerHTML = '';
      setLoading('recSubmit', true);
      fetch('/api/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
      }).then(function (res) {
        setLoading('recSubmit', false);
        if (res.j && res.j.ok) {
          var reply = payload.replyEmail;
          renderRecoverySuccess(res.j.ticket, res.j.email, reply, $('recResult'));
          recForm.reset();
          buildRecoveryPathSelect();
          updateRecTimingCount();
          showMsg('recMsg', '', true);
          if ($('recResult').scrollIntoView) $('recResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          var code = res.j && res.j.code;
          var map = { invalid_account_email: 'recErrAccountEmail', invalid_reply_email: 'recErrReplyEmail', invalid_signup_path: 'recErrPath', country_required: 'recErrCountry', services_required: 'recErrServices', rate_limited: 'errRate' };
          showMsg('recMsg', t(map[code] || 'errGeneric'), false);
        }
      }).catch(function () {
        setLoading('recSubmit', false);
        showMsg('recMsg', t('errNetwork'), false);
      });
    });
  }

  /* ---------- Account suspension appeal form ---------- */
  var apExplainEl = $('apExplanation');
  var apEvidenceEl = $('apEvidenceDetail');
  function updateAppealCounts() {
    var c1 = $('apExplanationCount'), c2 = $('apEvidenceCount');
    if (c1 && apExplainEl) c1.textContent = String(apExplainEl.value.length);
    if (c2 && apEvidenceEl) c2.textContent = String(apEvidenceEl.value.length);
  }
  if (apExplainEl) apExplainEl.addEventListener('input', updateAppealCounts);
  if (apEvidenceEl) apEvidenceEl.addEventListener('input', updateAppealCounts);

  function renderAppealSuccess(ticket, emailInfo, container) {
    container.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'ticket-box success';
    box.innerHTML =
      '<div class="ticket-head"><span class="badge ok">' + esc(t('stOpen')) + '</span><span class="ticket-no">' + esc(ticket.no) + '</span>' +
      '<button type="button" class="copy-btn" data-copy="' + esc(ticket.no) + '">' + esc(t('copyNo')) + '</button></div>' +
      '<div style="font-size:16px;font-weight:800;letter-spacing:-0.02em;margin:2px 0 4px">' + esc(t('apSuccessTitle')) + '</div>' +
      '<p class="ticket-note" style="margin:0 0 6px">' + esc(t('apSuccessSub')) + '</p>' +
      '<p class="ticket-note" style="margin:0 0 4px;color:' + (emailInfo && emailInfo.confirmation ? '#86efac' : '#fcd34d') + '">' +
      esc(emailInfo && emailInfo.confirmation ? t('apSuccessEmailOk') : t('apSuccessEmailFail')) + '</p>' +
      '<p class="ticket-note" style="margin:0 0 8px">' + esc(t('apSuccessRules')) + '</p>' +
      '<div class="ticket-meta"><span>' + esc(catName(ticket.category)) + '</span><span>' + esc(ticket.subject) + '</span></div>' +
      '<div style="margin-top:12px"><button type="button" class="btn" id="apGoLookupBtn">' + esc(t('successLookupBtn')) + '</button></div>';
    container.appendChild(box);
    var go = $('apGoLookupBtn');
    if (go) go.addEventListener('click', function () {
      $('lkNo').value = ticket.no;
      $('lkEmail').value = ticket.email || '';
      showView('home', { push: true, hash: 'lookup', scrollTo: 'lookup' });
      doLookup();
    });
  }

  var apForm = $('appealForm');
  if (apForm) {
    apForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var payload = {
        accountEmail: ($('apAccountEmail').value || '').trim(),
        reasonCode: $('apReason').value,
        explanation: ($('apExplanation').value || '').trim(),
        evidenceLinks: ($('apEvidenceLinks').value || '').trim(),
        evidenceDetail: ($('apEvidenceDetail').value || '').trim(),
        confirmRules: !!$('apConfirm').checked,
        website: $('apWebsite').value,
        lang: lang,
      };
      if (!EMAIL_RE.test(payload.accountEmail)) { showMsg('apMsg', t('apErrAccountEmail'), false); $('apAccountEmail').focus(); return; }
      if (!payload.reasonCode) { showMsg('apMsg', t('apErrReason'), false); $('apReason').focus(); return; }
      if (payload.explanation.length < 10) { showMsg('apMsg', t('apErrExplanation'), false); $('apExplanation').focus(); return; }
      if (payload.evidenceDetail.length < 10) { showMsg('apMsg', t('apErrEvidence'), false); $('apEvidenceDetail').focus(); return; }
      if (!payload.confirmRules) { showMsg('apMsg', t('apErrConfirm'), false); $('apConfirm').focus(); return; }
      showMsg('apMsg', '', true);
      $('apResult').innerHTML = '';
      setLoading('apSubmit', true);
      fetch('/api/appeal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
      }).then(function (res) {
        setLoading('apSubmit', false);
        if (res.j && res.j.ok) {
          renderAppealSuccess(res.j.ticket, res.j.email, $('apResult'));
          apForm.reset();
          buildAppealReasonSelect();
          updateAppealCounts();
          showMsg('apMsg', '', true);
          if ($('apResult').scrollIntoView) $('apResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          var code = res.j && res.j.code;
          if (code === 'appeal_already_submitted') {
            showMsg('apMsg', t('apErrAlready') + (res.j.ticketNo ? ': ' + res.j.ticketNo : ''), false);
            return;
          }
          var map = { invalid_account_email: 'apErrAccountEmail', invalid_reason: 'apErrReason', explanation_too_short: 'apErrExplanation', evidence_required: 'apErrEvidence', rules_not_confirmed: 'apErrConfirm', rate_limited: 'errRate' };
          showMsg('apMsg', t(map[code] || 'errGeneric'), false);
        }
      }).catch(function () {
        setLoading('apSubmit', false);
        showMsg('apMsg', t('errNetwork'), false);
      });
    });
  }

  /* ---------- Copy buttons (delegated) ---------- */
  document.addEventListener('click', function (ev) {
    var tEl = ev.target;
    if (!tEl || !tEl.getAttribute) return;
    var val = tEl.getAttribute('data-copy');
    if (val) copyText(val, tEl);
  });

  /* ---------- Top nav / view links ---------- */
  document.addEventListener('click', function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest('a[data-view-link]') : null;
    if (!target) return;
    ev.preventDefault();
    var view = target.getAttribute('data-view-link');
    var wasHome = currentView === 'home';
    if (view === 'recovery') {
      showView('recovery', { push: true, smooth: wasHome });
    } else if (view === 'appeal') {
      showView('appeal', { push: true, smooth: wasHome });
    } else {
      var hash = target.getAttribute('data-scroll') || '';
      if (!hash) {
        var href = target.getAttribute('href') || '';
        var idx = href.indexOf('#');
        if (idx >= 0) hash = href.slice(idx + 1);
      }
      showView('home', { push: true, hash: hash, scrollTo: hash, smooth: wasHome });
      if (!hash) window.scrollTo({ top: 0, behavior: wasHome ? 'smooth' : 'auto' });
    }
  });

  window.addEventListener('popstate', function () {
    var params = null;
    try { params = new URLSearchParams(location.search); } catch (e) { /* ignore */ }
    var view = 'home';
    if (params && params.get('tab') === 'recovery') view = 'recovery';
    else if (params && (params.get('tab') === 'appeal' || params.get('category') === 'appeal')) view = 'appeal';
    showView(view, { push: false });
    if (view === 'home' && location.hash) {
      setTimeout(function () {
        try {
          var el = document.querySelector(location.hash);
          if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
        } catch (e) { /* ignore */ }
      }, 0);
    }
  });

  /* ---------- Search box ---------- */
  var searchEl = $('faqSearch');
  var clearEl = $('searchClear');
  function onSearchInput() {
    curQuery = searchEl ? searchEl.value : '';
    if (clearEl) clearEl.classList.toggle('show', !!curQuery);
    if (curQuery.trim() && curCat !== 'all') { curCat = 'all'; renderChips(); }
    renderFaq();
  }
  if (searchEl) {
    searchEl.addEventListener('input', onSearchInput);
    searchEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        var fq = $('faq');
        if (fq && fq.scrollIntoView) fq.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
  if (clearEl) {
    clearEl.addEventListener('click', function () {
      if (searchEl) { searchEl.value = ''; searchEl.focus(); }
      onSearchInput();
    });
  }

  /* ---------- Language switching ---------- */
  function applyI18n() {
    document.documentElement.lang = lang;
    updateDocTitle();
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      var v = t(k);
      if (v) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-ph');
      var v = t(k);
      if (v) el.setAttribute('placeholder', v);
    });
    document.querySelectorAll('.lang-switch button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    buildCategorySelect();
    buildRecoveryPathSelect();
    buildAppealReasonSelect();
    buildCountryList();
    renderTiles();
    renderChips();
    renderFaq();
    updateMsgCount();
    updateRecTimingCount();
    updateAppealCounts();
    loadStatus();
  }

  document.querySelectorAll('.lang-switch button').forEach(function (b) {
    b.addEventListener('click', function () {
      var nl = b.getAttribute('data-lang');
      if (nl === lang) return;
      lang = nl;
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
      applyI18n();
    });
  });

  /* ---------- Init ---------- */
  buildIndex();
  try {
    var params = new URLSearchParams(location.search);
    var tabParam = params.get('tab');
    if (tabParam === 'recovery') currentView = 'recovery';
    if (tabParam === 'appeal' || params.get('category') === 'appeal') currentView = 'appeal';
    var emailParam = params.get('email');
    if (emailParam && $('recAccountEmail')) $('recAccountEmail').value = String(emailParam).trim().slice(0, 254);
    if (emailParam && $('apAccountEmail')) $('apAccountEmail').value = String(emailParam).trim().slice(0, 254);
    var reasonParam = params.get('reason');
    if (reasonParam) buildAppealReasonSelect(String(reasonParam).trim().slice(0, 40));
    var noParam = params.get('no');
    if (noParam) {
      $('lkNo').value = String(noParam).toUpperCase();
      if (currentView === 'home') {
        setTimeout(function () {
          var lk = $('lookup');
          if (lk && lk.scrollIntoView) lk.scrollIntoView({ block: 'start' });
        }, 150);
      }
    }
    var catParam = params.get('cat');
    if (catParam && DATA.categories.some(function (c) { return c.id === catParam; })) curCat = catParam;
  } catch (e) { /* ignore */ }
  applyI18n();
  updateViewUI();
})();
