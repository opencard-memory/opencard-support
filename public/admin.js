/* OpenCard Support — Admin console */
(function () {
  'use strict';

  var KEY = 'oc_support_admin';
  var token = '';
  try { token = sessionStorage.getItem(KEY) || ''; } catch (e) { /* ignore */ }
  var state = null;
  var expanded = {};
  var replyDraft = {};
  var catSelectReady = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtKst(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).reduce(function (a, p) { a[p.type] = p.value; return a; }, {});
    return f.year + '-' + f.month + '-' + f.day + ' ' + f.hour + ':' + f.minute + ' KST';
  }
  function showMsg(id, text, ok) {
    var el = $(id);
    if (!el) return;
    el.textContent = text || '';
    el.className = 'admin-msg' + (text ? (ok ? ' ok' : ' err') : '');
  }
  function api(path, opts) {
    opts = opts || {};
    var headers = Object.assign({}, opts.headers || {});
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    return fetch(path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) { var err = new Error('unauthorized'); err.unauthorized = true; throw err; }
        if (!r.ok && j && j.ok !== true) throw new Error(j.error || ('HTTP ' + r.status));
        return j;
      });
    });
  }

  function statusLabel(st) {
    return ({ open: '접수됨 Open', in_progress: '처리 중 In Progress', resolved: '답변 완료 Resolved' })[st] || st;
  }
  function statusCls(st) {
    return ({ open: 'info', in_progress: 'warn', resolved: 'ok' })[st] || 'neutral';
  }
  function catLabel(id) {
    var list = (state && state.categories) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return id;
  }

  function buildCategoryFilter() {
    if (catSelectReady || !state) return;
    var sel = $('filterCategory');
    (state.categories || []).forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.id;
      o.textContent = c.name;
      sel.appendChild(o);
    });
    catSelectReady = true;
  }

  function getFiltered() {
    var tickets = (state && state.tickets) || [];
    var fs = $('filterStatus').value;
    var fc = $('filterCategory').value;
    var q = ($('filterQuery').value || '').trim().toLowerCase();
    return tickets.filter(function (t) {
      if (fs !== 'all' && t.status !== fs) return false;
      if (fc !== 'all' && t.category !== fc) return false;
      if (!q) return true;
      var hay = [t.no, t.subject, t.name, t.email, t.message, t.category].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function renderStats() {
    var c = (state && state.counts) || { total: 0, open: 0, in_progress: 0, resolved: 0 };
    $('statTotal').textContent = c.total || 0;
    $('statOpen').textContent = c.open || 0;
    $('statProgress').textContent = c.in_progress || 0;
    $('statResolved').textContent = c.resolved || 0;
    $('metaLine').textContent = '업데이트 ' + fmtKst(state && state.generatedAt) + ' · Resend ' + (state && state.resendConfigured ? '연결됨' : '미설정');
  }

  function recoveryHtml(t) {
    var r = t && t.recovery;
    if (!r) return '';
    var rows = [
      ['복구할 계정 (원래 사용하던 이메일)', r.accountEmail || '—'],
      ['회신 이메일', r.replyEmail || t.email || '—'],
      ['가입한 경로', (r.signupPathLabel || r.signupPath || '—') + (r.signupPath ? ' (' + r.signupPath + ')' : '')],
      ['주로 사용하는 국가 / 최근 접속 국가', r.country || '—'],
      ['사용 중인 서비스 · 보유 인스턴스명', r.services || '—'],
      ['가입/마지막 로그인 시기 및 추가 설명', r.timing || '—'],
    ];
    return '<div class="rec-admin-box"><div class="rec-admin-title">계정 복구 신청 정보</div>' +
      rows.map(function (row) {
        return '<div class="rec-admin-row"><span class="k">' + esc(row[0]) + '</span><span class="v">' + esc(row[1]) + '</span></div>';
      }).join('') + '</div>';
  }

  function appealHtml(t) {
    var a = t && t.appeal;
    if (!a) return '';
    var rows = [
      ['정지된 계정 이메일', a.accountEmail || t.email || '—'],
      ['정지 사유', (a.reasonLabel || a.reasonCode || '—') + (a.reasonCode ? ' (' + a.reasonCode + ')' : '')],
      ['상세 해명 / 소명 내용', a.explanation || '—'],
      ['증거 자료 링크', a.evidenceLinks || '—'],
      ['증빙 상세 내역', a.evidenceDetail || '—'],
      ['항소 규정 확인', a.confirmRules ? '확인함' : '미확인'],
    ];
    return '<div class="rec-admin-box"><div class="rec-admin-title">계정 정지 항소 신청 정보</div>' +
      rows.map(function (row) {
        return '<div class="rec-admin-row"><span class="k">' + esc(row[0]) + '</span><span class="v" style="white-space:pre-wrap">' + esc(row[1]) + '</span></div>';
      }).join('') + '</div>';
  }

  function renderList() {
    var list = getFiltered();
    $('listCount').textContent = list.length + '건 표시 (전체 ' + (((state && state.tickets) || []).length) + '건)';
    var box = $('ticketList');
    if (!list.length) {
      box.innerHTML = '<div class="empty-line">조건에 맞는 문의가 없습니다.</div>';
      return;
    }
    box.innerHTML = list.map(function (t) {
      var isOpen = !!expanded[t.no];
      var replies = (t.replies || []).map(function (r) {
        return '<div class="msg support"><div class="msg-head"><span class="who">OpenCard Support 답변</span><span class="when">' + esc(fmtKst(r.at)) + '</span></div><div class="msg-body">' + esc(r.message) + '</div></div>';
      }).join('');
      var events = (t.events || []).slice(-6).map(function (e) { return e.type + ':' + (e.detail || ''); }).join(' · ');
      var draft = replyDraft[t.no] || '';
      return '<div class="admin-item ' + esc(t.status) + '" data-ticket="' + esc(t.no) + '">' +
        '<div class="ai-head" data-toggle="' + esc(t.no) + '">' +
          '<span class="badge ' + statusCls(t.status) + '">' + esc(statusLabel(t.status)) + '</span>' +
          '<span class="badge neutral">' + esc(catLabel(t.category)) + '</span>' +
          '<span class="ticket-no" style="font-size:13.5px">' + esc(t.no) + '</span>' +
          '<span style="flex:1 1 auto;min-width:120px">' + esc(t.subject) + '</span>' +
          '<span class="muted small" style="font-weight:600">' + esc(fmtKst(t.createdAt)) + '</span>' +
          '<span class="muted small" style="font-weight:600">' + (isOpen ? '▲' : '▼') + '</span>' +
        '</div>' +
        '<div class="ai-sub">' + esc(t.name) + ' &lt;' + esc(t.email) + '&gt; · 언어 ' + (t.lang === 'en' ? 'EN' : 'KO') + ' · 답변 ' + ((t.replies || []).length) + '개 · 최근 업데이트 ' + esc(fmtKst(t.updatedAt)) + '</div>' +
        (isOpen ? (
          '<div class="ai-body">' +
            (t.recovery ? recoveryHtml(t) : (t.appeal ? appealHtml(t) : '<div class="msg user"><div class="msg-head"><span class="who">' + esc(t.name) + ' 문의 접수</span><span class="when">' + esc(fmtKst(t.createdAt)) + '</span></div><div class="msg-body">' + esc(t.message) + '</div></div>')) +
            ((t.recovery || t.appeal) ? '<div class="msg user"><div class="msg-head"><span class="who">' + esc(t.name) + ' 원문</span><span class="when">' + esc(fmtKst(t.createdAt)) + '</span></div><div class="msg-body">' + esc(t.message) + '</div></div>' : '') +
            replies +
            '<div class="admin-reply-box">' +
              '<textarea data-reply-text="' + esc(t.no) + '" placeholder="답변 내용을 입력하세요. 등록하면 접수하신 이메일로 답변 메일이 발송됩니다.">' + esc(draft) + '</textarea>' +
              '<div class="admin-row" style="margin-top:8px">' +
                '<select data-reply-status="' + esc(t.no) + '" aria-label="답변 시 상태">' +
                  '<option value="">답변 등록 시 처리 중으로</option>' +
                  '<option value="open">상태 유지: 접수됨 Open</option>' +
                  '<option value="in_progress">처리 중 In Progress</option>' +
                  '<option value="resolved">답변 완료 Resolved</option>' +
                '</select>' +
                '<label class="small" style="display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-reply-notify="' + esc(t.no) + '" checked> 이메일 발송</label>' +
                '<span style="flex:1"></span>' +
                '<button type="button" class="mini-btn primary" data-send-reply="' + esc(t.no) + '">답변 등록</button>' +
              '</div>' +
            '</div>' +
            '<div class="admin-row">' +
              '<select data-status-select="' + esc(t.no) + '" aria-label="상태 변경">' +
                '<option value="">상태 변경…</option>' +
                '<option value="open">접수됨 Open</option>' +
                '<option value="in_progress">처리 중 In Progress</option>' +
                '<option value="resolved">답변 완료 Resolved</option>' +
              '</select>' +
              '<label class="small" style="display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-status-notify="' + esc(t.no) + '"> 상태 변경 메일 발송</label>' +
              '<button type="button" class="mini-btn" data-change-status="' + esc(t.no) + '">상태 변경</button>' +
              '<span style="flex:1"></span>' +
              '<button type="button" class="mini-btn danger" data-del-ticket="' + esc(t.no) + '">티켓 삭제</button>' +
            '</div>' +
            '<div class="ai-sub" style="margin-top:8px">기록: ' + esc(events || '—') + '</div>' +
            '<div class="admin-msg" data-ticket-msg="' + esc(t.no) + '"></div>' +
          '</div>'
        ) : '') +
      '</div>';
    }).join('');
  }

  function render() {
    if (!state) return;
    buildCategoryFilter();
    renderStats();
    renderList();
  }

  function refresh() {
    return api('/api/admin/state').then(function (j) {
      state = j;
      $('loginPanel').classList.add('hidden');
      $('dash').classList.remove('hidden');
      render();
    }).catch(function (e) {
      if (e && e.unauthorized) {
        $('dash').classList.add('hidden');
        $('loginPanel').classList.remove('hidden');
        showMsg('loginMsg', token ? '토큰이 올바르지 않습니다.' : '', false);
      } else {
        showMsg('dashMsg', '불러오기 실패: ' + (e && e.message ? e.message : e), false);
      }
    });
  }

  function setTicketMsg(no, text, ok) {
    var el = document.querySelector('[data-ticket-msg="' + no + '"]');
    if (!el) { showMsg('dashMsg', text, ok); return; }
    el.textContent = text || '';
    el.className = 'admin-msg' + (text ? (ok ? ' ok' : ' err') : '');
  }

  $('loginForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    token = ($('adminToken').value || '').trim();
    if (!token) { showMsg('loginMsg', '토큰을 입력해 주세요.', false); return; }
    try { sessionStorage.setItem(KEY, token); } catch (e) { /* ignore */ }
    showMsg('loginMsg', '', true);
    refresh();
  });

  $('logoutBtn').addEventListener('click', function () {
    token = '';
    try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    $('dash').classList.add('hidden');
    $('loginPanel').classList.remove('hidden');
    $('adminToken').value = '';
  });

  $('reloadBtn').addEventListener('click', function () { refresh(); });
  $('filterStatus').addEventListener('change', renderList);
  $('filterCategory').addEventListener('change', renderList);
  $('filterQuery').addEventListener('input', renderList);

  document.addEventListener('input', function (ev) {
    var tEl = ev.target;
    if (!tEl || !tEl.getAttribute) return;
    var no = tEl.getAttribute('data-reply-text');
    if (no) replyDraft[no] = tEl.value;
  });

  document.addEventListener('click', function (ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;

    var toggleNo = el.getAttribute('data-toggle');
    if (!toggleNo && el.closest) {
      var head = el.closest('[data-toggle]');
      if (head) toggleNo = head.getAttribute('data-toggle');
    }
    if (toggleNo) {
      if (expanded[toggleNo]) delete expanded[toggleNo]; else expanded[toggleNo] = true;
      renderList();
      return;
    }

    var sendNo = el.getAttribute('data-send-reply');
    if (sendNo) {
      var ta = document.querySelector('[data-reply-text="' + sendNo + '"]');
      var stSel = document.querySelector('[data-reply-status="' + sendNo + '"]');
      var nChk = document.querySelector('[data-reply-notify="' + sendNo + '"]');
      var msg = ta ? ta.value.trim() : '';
      if (!msg) { setTicketMsg(sendNo, '답변 내용을 입력해 주세요.', false); return; }
      var body = { message: msg, notify: !!(nChk && nChk.checked) };
      if (stSel && stSel.value) body.status = stSel.value;
      el.disabled = true;
      setTicketMsg(sendNo, '등록 중…', true);
      api('/api/admin/tickets/' + encodeURIComponent(sendNo) + '/replies', { method: 'POST', body: body }).then(function (j) {
        var mail = j.notified ? (j.notified.ok ? ' · 메일 발송됨' : (' · 메일 실패: ' + (j.notified.error || ''))) : ' · 메일 미발송';
        delete replyDraft[sendNo];
        showMsg('dashMsg', sendNo + ' 답변이 등록되었습니다' + mail, true);
        return refresh();
      }).catch(function (e) {
        el.disabled = false;
        setTicketMsg(sendNo, '등록 실패: ' + (e && e.message ? e.message : e), false);
      });
      return;
    }

    var chgNo = el.getAttribute('data-change-status');
    if (chgNo) {
      var sel = document.querySelector('[data-status-select="' + chgNo + '"]');
      var nChk2 = document.querySelector('[data-status-notify="' + chgNo + '"]');
      if (!sel || !sel.value) { setTicketMsg(chgNo, '변경할 상태를 선택해 주세요.', false); return; }
      el.disabled = true;
      api('/api/admin/tickets/' + encodeURIComponent(chgNo), { method: 'PATCH', body: { status: sel.value, notify: !!(nChk2 && nChk2.checked) } }).then(function (j) {
        var mail = j.notified ? (j.notified.ok ? ' · 메일 발송됨' : (' · 메일 실패: ' + (j.notified.error || ''))) : '';
        showMsg('dashMsg', chgNo + ' 상태가 "' + statusLabel(sel.value) + '"(으)로 변경되었습니다' + mail, true);
        return refresh();
      }).catch(function (e) {
        el.disabled = false;
        setTicketMsg(chgNo, '상태 변경 실패: ' + (e && e.message ? e.message : e), false);
      });
      return;
    }

    var delNo = el.getAttribute('data-del-ticket');
    if (delNo) {
      if (!confirm(delNo + ' 티켓을 완전히 삭제할까요? 되돌릴 수 없습니다.')) return;
      api('/api/admin/tickets/' + encodeURIComponent(delNo), { method: 'DELETE' }).then(function () {
        delete expanded[delNo];
        delete replyDraft[delNo];
        showMsg('dashMsg', delNo + ' 티켓이 삭제되었습니다.', true);
        return refresh();
      }).catch(function (e) { showMsg('dashMsg', '삭제 실패: ' + (e && e.message ? e.message : e), false); });
    }
  });

  if (token) refresh();
})();
