// ✍️ 결재함 + ⏰ 정기 업무판 + 🔋 팀별 사용 한도 + 📅 월간 기록. index.html 위쪽 단추 네 개와 그 창을 그린다.
// 자료는 도우미(127.0.0.1:8778)가 준다. 여기서 승인해도 고객에게 보내는 일은 없다. 보내기는 대표님이 직접 한다.
(function () {
  const API = 'http://127.0.0.1:8778/', $ = id => document.getElementById(id);
  const OFF = '도우미가 꺼져 있거나 예전 판입니다. 회사 폴더의 서버실행.bat 을 더블클릭해 주십시오.';
  const PAIR = { okBtn: 'okBox', rtBtn: 'rtBox', lmBtn: 'lmBox', moBtn: 'moBox' };
  if (!$('okBtn')) return;
  document.head.insertAdjacentHTML('beforeend', `<style>
  #okBox, #rtBox, #lmBox, #moBox { width:min(640px,calc(100vw - 32px)); }
  .wb { border:1px solid var(--line); border-radius:5px; padding:8px 10px; margin:0 0 10px; overflow-wrap:anywhere; }
  .wb a { color:var(--accent); } .wb h4 { margin:0 0 4px; font-size:1em; } .wb p { margin:3px 0; }
  .wb pre { white-space:pre-wrap; overflow-wrap:anywhere; font:inherit; margin:6px 0; padding:8px; border-radius:4px; background:rgba(0,0,0,.18); max-height:260px; overflow:auto; }
  .wb .warn { color:#ff9d8a; } body.light .wb .warn { color:#b3261e; } .wb .good { color:#7fd99a; } body.light .wb .good { color:#1b7a3d; }
  .wb .btns { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; } .wb .btns button { padding:4px 10px; font-size:.9em; }
  .wb .btns .main { background:var(--accent); color:#111; border-color:var(--accent); }
  .wb textarea { width:100%; box-sizing:border-box; min-height:58px; margin-top:6px; font:inherit; padding:6px 8px; border-radius:4px; border:1px solid var(--line); background:rgba(0,0,0,.2); color:inherit; } body.light .wb textarea { background:#fff; }
  .wb ul { margin:4px 0; } .wb table { width:100%; border-collapse:collapse; font-size:.9em; } .wb td, .wb th { text-align:left; border-top:1px solid var(--line); padding:3px 6px 3px 0; vertical-align:top; }
  .wb .fill { height:8px; border-radius:4px; background:rgba(128,128,128,.3); overflow:hidden; margin:5px 0; } .wb .fill i { display:block; height:100%; background:#7fd99a; } .wb .fill.mid i { background:#ffc04d; } .wb .fill.full i { background:#ff7b6b; }
  .wb .lim { display:flex; flex-wrap:wrap; gap:6px; align-items:center; justify-content:space-between; } .wb .lim h4 { margin:0; } .wb .lim input { width:5em; font:inherit; padding:2px 6px; border-radius:4px; border:1px solid var(--line); background:rgba(0,0,0,.2); color:inherit; text-align:right; } body.light .wb .lim input { background:#fff; }
  #moBox > details { margin:0 0 10px; } #moBox summary { cursor:pointer; font-weight:bold; padding:4px 0; } #moBox select { flex:1; max-width:none; text-align:center; font-weight:bold; }
  .wb .dots { display:flex; flex-wrap:wrap; gap:8px; margin-top:4px; font-size:.85em; } .wbmsg { min-height:1.4em; }
  </style>`);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const btn = (text, fn, cls) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = fn; return b; };
  const get = async p => { const r = await fetch(API + p, { cache: 'no-store' }), j = await r.json(); if (!r.ok) throw Error(j.error || ''); return j; };
  const file = p => { p = teamPath(p); // 회사 폴더 안 파일은 화면에서, 인터넷 주소는 새 창에서 연다
    const web = /^https:\/\//.test(p), a = el('a', (web ? '🔗 ' : '📄 ') + p);
    if (!web && /^[a-z][a-z\d+.-]*:|^[/\\]|\.\./i.test(p)) return el('span', p);
    a.href = web ? p : p.replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/'); a.target = '_blank'; a.rel = 'noopener';
    if (!web && /\.md$/i.test(p) && typeof openShow === 'function') a.onclick = e => { e.preventDefault(); close(); openShow({ 누가: '비서', 보여줄: [p], 보여줄제목: p.split('/').pop() }); }; // md는 화면 안에서 보기 좋게
    return a;
  };
  const line = (label, list) => { const p = el('p'); p.append(el('small', label + ' ')); list.forEach((x, i) => p.append(i ? ', ' : '', file(x))); return p; };

  // ── 창 열고 닫기
  const close = () => Object.entries(PAIR).forEach(([b, x]) => { $(x).classList.remove('open'); $(b).classList.remove('on'); });
  Object.entries(PAIR).forEach(([b, x]) => $(b).onclick = () => {
    const open = !$(x).classList.contains('open'); close();
    ['todo', 'files'].forEach(id => $(id).classList.remove('open')); ['todoBtn', 'filesBtn'].forEach(id => $(id).classList.remove('on'));
    if (open) { $(x).classList.add('open'); $(b).classList.add('on'); ({ okBtn: loadOk, rtBtn: loadRt, lmBtn: loadLm, moBtn: loadMo })[b](true); }
  });
  document.addEventListener('click', e => { if (!e.target.isConnected) return; if (e.target.closest('.todoX') || !e.target.closest('#okBox, #rtBox, #lmBox, #moBox, #okBtn, #rtBtn, #lmBtn, #moBtn')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  Object.values(PAIR).forEach(id => ['keydown', 'keyup', 'keypress'].forEach(t => $(id).addEventListener(t, e => { if (e.key !== 'Escape') e.stopPropagation(); }))); // 화면 단축키가 글자를 가로채지 않게
  function head(box, title, help, msg) {
    box.innerHTML = '<button class="todoX" type="button" aria-label="닫기" title="닫기">✕</button>';
    box.append(el('h3', title), el('small', help), el('div', msg || '', 'wbmsg'));
  }

  // ── ✍️ 결재함
  const NAME = { 대기: '결재를 기다립니다', 고치는중: '✏️ 고치는 중', 준비완료: '👍 보낼 준비 완료 (아직 안 보냄)', 보냄: '✅ 보냄', 내림: '⛔ 안 쓰기로 함', 완료: '☑ 이미 완료한 일', 못읽음: '⚠ 파일을 읽지 못했습니다' };
  let items = null, okMsg = '', busy = false, rejecting = null; // rejecting = {id, 말, 할것: 반려|완료}: 이유나 메모를 쓰는 동안 다시 그려도 글이 남게
  async function loadOk(force) {
    let next; try { next = await get('approvals'); if (!Array.isArray(next)) next = null; } catch (e) { next = null; }
    const same = JSON.stringify(next) === JSON.stringify(items); items = next;
    $('okN').textContent = items ? items.filter(x => x.상태 === '대기').length : '?';
    if ($('okBox').classList.contains('open') && (force || !same)) drawOk();
  }
  async function act(x, what, words) {
    if (busy) return; busy = true;
    try {
      const r = await fetch(API + 'approval', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: x.id, 판: x.판, 할것: what, 말: words || '' }) }), j = await r.json();
      okMsg = r.ok ? { 승인: '👍 보낼 준비가 됐습니다. 아직 보내지 않았습니다. 복사해서 직접 보내 주십시오.', 반려: `↩ ${x.직원 || '비서'}에게 돌려보냈습니다. 이유는 다음 일에도 기억합니다.`, 보냄: '✅ 보낸 것으로 적었습니다.', 내림: '⛔ 안 쓰기로 적었습니다.', 완료: '☑ 이미 완료한 일로 끝냈습니다. 메모는 업무일지에도 남겼습니다.', 되돌리기: '↩ 결재 대기로 되돌렸습니다.' }[what] : '⚠ ' + j.error;
      if (r.ok) rejecting = null;
    } catch (e) { okMsg = '⚠ ' + OFF; }
    busy = false; await loadOk(true);
  }
  const copy = (b, text) => navigator.clipboard.writeText(text).then(() => { const t = b.textContent; b.textContent = '✔ 복사했습니다'; setTimeout(() => b.textContent = t, 1500); }, () => { okMsg = '⚠ 복사가 막혔습니다. 글을 직접 골라 복사해 주십시오.'; drawOk(); });
  function checkBox(c) {
    if (!c) return el('p', '🔍 검수 기록이 없습니다. 금액과 날짜를 직접 확인해 주십시오.', 'warn');
    const good = c.결과 === '통과', d = el('details'), rows = c.줄 || [];
    const say = { 통과: `검수 통과: ${c.누가}가 원본과 맞춰 봤습니다`, 틀림: '검수에서 안 맞는 곳이 있습니다', '일부 확인 못 함': '원본을 찾지 못한 것이 있습니다', '검수 못 함': '검수하지 못했습니다. 직접 확인해 주십시오' }[c.결과] || c.결과;
    d.open = !good; d.append(el('summary', '🔍 ' + say, good ? 'good' : 'warn'));
    if (rows.length) {
      const t = el('table'), h = el('tr'); ['', '글', '원본', '출처'].forEach(s => h.append(el('th', s))); t.append(h);
      rows.forEach(r => { const tr = el('tr'); [({ 맞음: '✅', 틀림: '❌' }[r.판정] || '❔') + ' ' + r.항목, r.글, r.원본, r.출처].forEach(s => tr.append(el('td', s))); t.append(tr); }); d.append(t);
    }
    return d;
  }
  function card(x) {
    const c = el('div', null, 'wb'), b = el('div', null, 'btns'), wait = x.상태 === '대기';
    c.append(el('h4', `${x.종류 === '견적서' ? '🧾' : '✉️'} ${x.제목}`));
    c.append(el('small', [NAME[x.상태] || x.상태, x.팀, x.직원, x.고친때 || x.올린때, x.판 > 1 ? x.판 + '번째 글' : ''].filter(Boolean).join(' · ')));
    if (x.상태 === '못읽음') return c;
    if (x.메모) c.append(el('p', '⚠ ' + x.메모, 'warn'));
    if (x.받는사람) c.append(el('p', '받는 사람: ' + x.받는사람));
    if (x.경고) c.append(el('p', '⚠ ' + x.경고, 'warn'));
    if (x.금액) c.append(el('p', '금액: ' + x.금액));
    if (x.반려 && x.상태 !== '보냄') c.append(el('p', '돌려보낸 이유: ' + x.반려));
    if (x.완료메모) c.append(el('p', '메모: ' + x.완료메모));
    if (['보냄', '내림', '완료'].includes(x.상태)) { b.append(btn('되돌리기', () => act(x, '되돌리기'))); c.append(b); return c; }
    c.append(el('pre', x.내용));
    if ((x.파일 || []).length) c.append(line('파일', x.파일));
    if ((x.근거 || []).length) c.append(line('확인한 원본', x.근거));
    c.append(checkBox(x.검수));
    const ask = 할것 => { rejecting = { id: x.id, 말: '', 할것 }; drawOk(); }, finish = () => btn('☑ 이미 완료', () => ask('완료'));
    if (rejecting?.id === x.id && (wait || (x.상태 === '준비완료' && rejecting.할것 === '완료'))) {
      const fin = rejecting.할것 === '완료', t = el('textarea'); t.placeholder = fin ? '어떻게 끝났는지 적어 주십시오. 비워 두어도 됩니다. 예: 어제 전화로 안내하고 끝냈습니다.' : '왜 돌려보내는지 적어 주십시오. 예: 금액에 부가세를 넣고, 인사말은 두 줄로 줄여 주십시오.'; t.value = rejecting.말; t.oninput = () => rejecting.말 = t.value;
      if (fin) b.append(btn('☑ 메모 남기고 완료', () => act(x, '완료', t.value.trim()), 'main'));
      else b.append(btn('↩ 이유와 함께 돌려보내기', () => { if (t.value.trim()) act(x, '반려', t.value.trim()); else t.focus(); }, 'main'));
      b.append(btn('취소', () => { rejecting = null; drawOk(); }));
      c.append(t, b); setTimeout(() => t.focus());
    } else if (wait) b.append(btn('👍 승인', () => act(x, '승인'), 'main'), btn('↩ 돌려보내기', () => ask('반려')), finish(), btn('⛔ 안 쓰기', () => act(x, '내림')));
    else if (x.상태 === '준비완료') {
      const mail = (x.받는사람 || '').match(/[\w.%+-]+@[\w.-]+\w/g);
      if (mail) b.append(btn('📋 주소', e => copy(e.currentTarget, mail.join(', '))));
      b.append(btn('📋 제목', e => copy(e.currentTarget, x.제목)), btn('📋 내용', e => copy(e.currentTarget, x.내용)), btn('✅ 제가 보냈습니다', () => act(x, '보냄'), 'main'), finish(), btn('되돌리기', () => act(x, '되돌리기')));
    }
    c.append(b); return c;
  }
  function drawOk() {
    const box = $('okBox'), top = box.scrollTop;
    head(box, '✍️ 결재함', '승인해도 바로 보내지 않습니다. 보낼 준비만 해 두고, 보내기는 대표님이 직접 하십시오.', okMsg);
    if (!items) return box.append(el('p', OFF));
    const done = x => ['보냄', '내림', '완료'].includes(x.상태), order = ['대기', '못읽음', '준비완료', '고치는중'];
    items.filter(x => !done(x)).sort((a, b) => order.indexOf(a.상태) - order.indexOf(b.상태)).forEach(x => box.append(card(x)));
    if (!items.some(x => !done(x))) box.append(el('p', '지금 결재할 것이 없습니다. 명령으로 메일 초안이나 견적서를 시키면 여기로 올라옵니다.'));
    const old = items.filter(done);
    if (old.length) { const d = el('details'); d.append(el('summary', `끝난 것 ${old.length}건`)); old.forEach(x => d.append(card(x))); box.append(d); }
    box.scrollTop = top;
  }

  // ── ⏰ 정기 업무판
  const DOT = { 좋음: '🟢', 주의: '🟡', 안됨: '🔴', 기다림: '⚪' };
  let rt = null, rtErr = '', me = null, meMsg = '';
  async function meSet(body, say) {
    try { const r = await fetch(API + 'self', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }), j = await r.json(); meMsg = r.ok ? say : '⚠ ' + j.error; }
    catch (e) { meMsg = '⚠ ' + OFF; }
    loadRt(true);
  }
  // 🌅 스스로 일하기: 정한 시각에 팀이 남은 일을 하나씩. 헛돌면 저절로 멈추고 대표님만 다시 켠다
  function selfCard() {
    const c = el('div', null, 'wb'), b = el('div', null, 'btns'), row = el('div', null, 'lim'), t = el('input');
    row.append(el('h4', '🌅 스스로 일하기 ' + (me.멈춤 ? '⛔ 멈춤' : me.켜짐 ? '켜짐' : '꺼짐')), btn(me.켜짐 ? '끄기' : '켜기', () => meSet({ 켜짐: !me.켜짐 }, me.켜짐 ? '스스로 일하기를 껐습니다.' : '스스로 일하기를 켰습니다. 아래에서 팀을 골라 주십시오.'), me.켜짐 ? '' : 'main'));
    c.append(row, el('p', '정한 시각에 팀장이 깨어나 할 일 목록에서 직원이 할 수 있는 일을 하나씩 합니다. 대표님을 기다리는 일은 건드리지 않고, 보내기와 결제는 결재함에서 멈춥니다.'));
    if (me.멈춤) { c.append(el('p', '⛔ ' + me.멈춤 + '. 기록을 보시고 괜찮으면 다시 켜 주십시오.', 'warn')); b.append(btn('▶ 다시 켜기', () => meSet({ 다시: true }, '다시 켰습니다.'), 'main')); }
    t.value = me.시각.join(', '); t.style.width = '11em'; t.style.textAlign = 'left'; t.setAttribute('aria-label', '깨어날 시각');
    const save = () => meSet({ 시각: t.value.split(/[\s,]+/).filter(Boolean) }, '깨어날 시각을 바꿨습니다.');
    t.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) save(); };
    const w = el('div', null, 'lim'); w.append(el('span', '깨어날 시각'), t, btn('저장', save)); w.style.justifyContent = 'flex-start'; c.append(w);
    me.팀.forEach(x => {
      const l = el('label'), k = el('input'), p = el('p'); k.type = 'checkbox'; k.checked = x.켜짐; k.style.width = 'auto'; k.onchange = () => meSet({ 팀: x.이름, 값: k.checked }, `${x.이름}을 ${k.checked ? '켰습니다' : '껐습니다'}.`);
      l.append(k, ` ${x.이름} `); p.append(l, el('small', x.다음 ? `할 수 있는 일 ${x.할수있음}가지 · 다음: ${x.다음.slice(0, 60)} ` : '스스로 할 수 있는 일이 없습니다 '));
      if (x.다음) p.append(btn('지금 한 번', () => meSet({ 지금: x.이름 }, `🌅 ${x.이름}이 시작했습니다. 끝나면 대화로 보고합니다.`)));
      c.append(p);
      x.막힘.forEach(s => { const q = el('p', `⚠ 두 번 해도 끝나지 않아 세워 뒀습니다: ${s.slice(0, 80)} `, 'warn'); q.append(btn('다시 해 보기', () => meSet({ 풀기: s }, '다시 해 보겠습니다.'))); c.append(q); });
    });
    if (me.기록.length) { const d = el('details'), u = el('ul'); d.append(el('summary', '스스로 한 일')); me.기록.forEach(r => u.append(el('li', `${r.때.slice(5)} ${r.팀}: ${r.일.slice(0, 60)} → ${r.결과}`))); d.append(u); c.append(d); }
    c.append(b, el('div', meMsg, 'wbmsg')); return c;
  }
  async function loadRt(force) {
    try { rt = await get('routine'); if (!rt.목록) throw Error(OFF); rtErr = ''; } catch (e) { rt = null; rtErr = e.message && !/fetch/i.test(e.message) ? e.message : OFF; }
    try { me = await get('self'); if (!me.팀) me = null; } catch (e) { me = null; }
    $('rtN').textContent = rt ? rt.목록.filter(x => x.상태 === '안됨').length + (me?.멈춤 ? 1 : 0) : '?';
    const box = $('rtBox'); if (box.classList.contains('open') && (force || !box.contains(document.activeElement))) drawRt();
  }
  function drawRt() {
    const box = $('rtBox'), top = box.scrollTop;
    head(box, '⏰ 정기 업무', '했다는 기록이 아니라 결과 파일을 직접 보고 표시합니다. 🟢 됨 🟡 일부만 됨 🔴 안 됨·챙길 것 있음 ⚪ 대표님 기다림');
    if (me) box.append(selfCard());
    if (!rt) return box.append(el('p', rtErr));
    if (!rt.목록.length) box.append(el('p', '아직 등록한 정기 업무가 없습니다. 명령 창에 이렇게 말해 보십시오. 예) "매주 월요일 9시까지 주간 매출 정리하는 일을 정기 업무로 등록해 줘"'));
    rt.목록.forEach(x => {
      const c = el('div', null, 'wb'), b = el('div', null, 'btns');
      c.append(el('h4', `${DOT[x.상태] || '🟡'} ${x.이름}`), el('small', [x.팀, x.언제, x.바로계산 ? '' : '마지막 결과 ' + (x.마지막 || '없음')].filter(Boolean).join(' · ')), el('p', x.설명, x.상태 === '안됨' ? 'warn' : ''));
      if ((x.줄 || []).length) { const u = el('ul'); x.줄.forEach(s => u.append(el('li', s))); c.append(u); }
      if (x.도움말 && x.상태 !== '좋음') c.append(el('p', '💡 ' + x.도움말));
      if ((x.지난 || []).length) { const d = el('div', null, 'dots'); x.지난.forEach(k => d.append(el('span', `${DOT[k.상태]} ${k.날}`))); c.append(d); }
      if (x.파일) c.append(line('결과', [x.파일]));
      if (x.명령) { b.append(btn('📝 명령 창에 넣기', () => { close(); const t = $('aiteam-text'); if ($('aiteam-box').style.display !== 'flex') $('aiteam-btn').click(); if (t.value.trim() && t.value !== x.명령 && !confirm('작성 중인 명령을 이 일로 바꾸시겠습니까?')) return; t.value = x.명령; t.focus(); })); c.append(b); }
      box.append(c);
    });
    box.append(el('small', `${rt.확인시각}에 확인했습니다. 목록은 메모리/정기업무.json 에서 바꿉니다.`)); box.scrollTop = top;
  }

  // ── 🔋 팀별 사용 한도
  let lm = null, lmMsg = '';
  const full = t => t.한도 && t.분 >= t.한도, near = t => t.한도 && t.분 >= t.한도 * .8;
  async function loadLm(force) {
    try { lm = await get('limits'); if (!lm.팀) lm = null; } catch (e) { lm = null; }
    $('lmN').textContent = lm ? lm.팀.filter(near).length : '?';
    const box = $('lmBox');
    if (box.classList.contains('open') && (force || !box.contains(document.activeElement))) drawLm(); // 숫자를 적는 동안은 다시 그리지 않는다
  }
  async function setLm(team, input) {
    const v = input.value.trim(), m = v === '' ? (team ? null : 0) : Number(v);
    try {
      const r = await fetch(API + 'limits', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ 팀: team, 분: m }) }), j = await r.json();
      lmMsg = r.ok ? `✅ ${team || '기본'} 한도를 ${m === null ? '기본값으로' : m ? m + '분으로' : '없음으로'} 바꿨습니다.` : '⚠ ' + j.error;
    } catch (e) { lmMsg = '⚠ ' + OFF; }
    loadLm(true);
  }
  function limRow(name, team, value, hint) {
    const r = el('div', null, 'lim'), s = el('span'), i = el('input');
    i.type = 'number'; i.min = 0; i.max = 1440; i.step = 10; i.value = value; i.placeholder = hint; i.setAttribute('aria-label', name + ' 하루 한도(분)');
    i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) setLm(team, i); };
    s.append('하루 ', i, '분 ', btn('저장', () => setLm(team, i))); r.append(el('h4', name), s); return r;
  }
  function drawLm() {
    const box = $('lmBox'), top = box.scrollTop;
    head(box, '🔋 팀별 사용 한도', '팀마다 하루에 AI가 일할 수 있는 시간입니다. 다 쓰면 하던 일까지만 하고 다음 일은 멈춥니다. 0은 한도 없음, 비우면 기본값입니다.', lmMsg);
    if (!lm) return box.append(el('p', OFF));
    const d = el('div', null, 'wb'); d.append(limRow('기본값', '', lm.기본, '0')); box.append(d);
    lm.팀.slice().sort((a, b) => full(b) - full(a) || near(b) - near(a) || b.분 - a.분).forEach(t => {
      const c = el('div', null, 'wb'), say = n => Number(n.toFixed(n < 10 ? 1 : 0)) + '분';
      c.append(limRow(t.이름, t.이름, t.기본값 ? '' : t.한도, String(lm.기본)));
      if (t.한도) { const f = el('div', null, 'fill' + (full(t) ? ' full' : near(t) ? ' mid' : '')), i = el('i'); i.style.width = Math.min(100, t.분 / t.한도 * 100) + '%'; f.append(i); c.append(f); }
      const ais = Object.entries(t.AI).map(([a, m]) => `${a} ${say(m)}`).join(', ');
      c.append(el('small', [`오늘 ${say(t.분)}` + (t.한도 ? ` / ${t.한도}분` : ' · 한도 없음'), t.횟수 ? `${t.횟수}번 (${ais})` : '', t.평균 != null ? `지난 7일 일한 날 평균 ${say(t.평균)}` : ''].filter(Boolean).join(' · ')));
      if (full(t)) c.append(el('p', '오늘 한도를 다 썼습니다. 한도를 늘리거나, 명령 창에서 "이번만 넘겨서 이어하기"를 누르십시오.', 'warn'));
      box.append(c);
    });
    box.append(el('small', '회사 화면의 명령과 대화만 셉니다. 클로드 앱이나 이 프로젝트 채팅에서 직접 한 일은 세지 못합니다.')); box.scrollTop = top;
  }
  // ── 📅 월간 기록 · 못 끝낸 일
  let mo = null, moMsg = '', moErr = '', moAt = '', moUndo = '', moBusy = false;
  const moName = m => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;
  async function loadMo(force) {
    const open = $('moBox').classList.contains('open');
    if (open && !force) return; // 보는 동안에는 저절로 다시 그리지 않는다
    try { const j = await get('month' + (open && moAt ? '?m=' + moAt : '')); if (!j.팀) throw Error(OFF); mo = j; if (open) moAt = j.달; moErr = ''; if (j.지금) $('moN').textContent = j.지난마감.length; }
    catch (e) { mo = null; moErr = e.message && !/fetch/i.test(e.message) ? e.message : OFF; $('moN').textContent = '?'; }
    if (open) drawMo();
  }
  async function moPost(url, body, say) {
    if (moBusy) return; moBusy = true; moUndo = '';
    try {
      const r = await fetch(API + url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }), j = await r.json();
      moMsg = r.ok && j.ok ? say : '⚠ ' + (j.error || OFF); moUndo = j.되돌리기 || '';
    } catch (e) { moMsg = '⚠ ' + OFF; }
    moBusy = false; loadMo(true);
  }
  function leftRow(x) {
    const c = el('div', null, 'wb'), b = el('div', null, 'btns'), later = x.상태 === '미룸';
    c.append(el('p', x.일), el('small', [x.팀, x.마감 ? dueText(x.마감) : '', later ? '⏸ 미룸' : x.상태, x.기다림 ? '기다림: ' + x.기다림 : ''].filter(Boolean).join(' · ')));
    const act = (name, what, say) => b.append(btn(name, () => moPost('todos', { 줄: [{ dir: x.dir, 일: x.일 }], 할것: what }, say)));
    act('✅ 끝났습니다', '완료', '✅ 끝난 일로 적었습니다.');
    if (later) act('↩ 다시 할 일로', '다시', '↩ 다시 할 일로 돌렸습니다.'); else act('⏸ 미루기', '미룸', '⏸ 미뤘습니다.');
    act('⛔ 하지 않기', '중지', '⛔ 안 하기로 적었습니다.');
    c.append(b); return c;
  }
  const opened = {}; // 버튼을 눌러 다시 그려도 펼친 칸은 그대로
  function fold(key, title, rows, open, cls) { const d = el('details'); d.open = opened[key] ?? open; d.ontoggle = () => opened[key] = d.open; d.append(el('summary', title, cls)); rows.forEach(r => d.append(r)); return d; }
  function drawMo() {
    const box = $('moBox'), top = box.scrollTop;
    head(box, '📅 월간 기록', '팀별 업무일지에서 저절로 모읍니다. 아래 단추를 누르면 비서가 한 장으로 정리하고 못 끝낸 일을 확인해서 보고합니다.', moMsg);
    if (moUndo) { const id = moUndo; box.append(btn('↩ 되돌리기', () => moPost('todos', { 되돌리기: id }, '↩ 되돌렸습니다.'))); }
    if (!mo) return box.append(el('p', moErr));
    const nav = el('div', null, 'wb lim'), at = mo.달들.indexOf(mo.달), sel = el('select', null, 'navsel');
    const to = m => { moAt = m; moMsg = moUndo = ''; loadMo(true).then(() => box.scrollTop = 0); };
    const step = (t, title, k) => { const b = btn(t, () => to(mo.달들[k])); b.title = title; b.setAttribute('aria-label', title); b.disabled = !mo.달들[k]; return b; };
    mo.달들.forEach((m, i) => { const o = el('option', moName(m) + (i ? '' : ' (지금까지)')); o.value = m; sel.append(o); });
    sel.value = mo.달; sel.setAttribute('aria-label', '달 고르기'); sel.onchange = () => to(sel.value);
    nav.append(step('◀', '이전 달', at + 1), sel, step('▶', '다음 달', at - 1)); box.append(nav);

    const c = el('div', null, 'wb'), b = el('div', null, 'btns'), n = mo.팀.reduce((a, t) => a + t.줄.length, 0);
    c.append(el('h4', `${moName(mo.달)}에 한 일 ${n}건`));
    c.append(mo.요약 ? line('비서가 정리한 한 장', [mo.요약]) : el('p', '아직 한 장 정리가 없습니다. 아래 단추를 누르면 비서가 정리하고, 못 끝낸 일도 하나씩 확인합니다.'), line('전체 기록', [mo.파일]));
    b.append(btn(mo.요약 ? '✨ 다시 정리하고 확인하기' : '✨ 비서에게 정리와 확인 맡기기', () => moPost('month', { 달: mo.달 }, '✨ 비서가 시작했습니다. 끝나면 대화로 보고합니다.'), 'main'));
    c.append(b); box.append(c);

    if (mo.못읽음.length) box.append(el('p', '⚠ 할 일 목록을 읽지 못한 팀: ' + mo.못읽음.join(', '), 'warn'));
    box.append(fold('late', `⏰ 마감이 지났는데 남은 일 ${mo.지난마감.length}건`, mo.지난마감.map(leftRow), true, mo.지난마감.length ? 'warn' : ''));
    box.append(fold('loose', `📌 마감 없이 남은 일 ${mo.마감없음.length}건`, mo.마감없음.map(leftRow), false));
    mo.팀.forEach(t => {
      const w = el('div'); let day = '', u;
      t.줄.forEach(r => { if (r.날 !== day) { day = r.날; u = el('ul'); w.append(el('b', `${Number(day.slice(5, 7))}/${Number(day.slice(8))}`), u); } u.append(el('li', (r.누가 ? r.누가 + ': ' : '') + r.말)); });
      box.append(fold(t.팀, `${t.팀}: ${t.날수}일 동안 ${t.줄.length}건`, [w], false));
    });
    box.scrollTop = top;
  }
  loadMo(); setInterval(() => { if (!document.hidden) loadMo(); }, 300000);
  loadLm(); setInterval(() => { if (!document.hidden) loadLm(); }, 15000);
  loadOk(); loadRt(); setInterval(() => { if (!document.hidden) loadOk(); }, 5000); setInterval(() => { if (!document.hidden) loadRt(); }, 300000);
})();
