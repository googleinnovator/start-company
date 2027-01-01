// 명령 창 + 💬 대화 + 🧠 두뇌(AI) 바꾸기. index.html 에 한 줄로 붙는다.
// 보내기·저장은 이 컴퓨터의 도우미(프로그램/도우미.py, 127.0.0.1:8778)가 받는다. 설정은 메모리/두뇌설정.js 에 있다.
(function () {
  const API = 'http://127.0.0.1:8778/';
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : '프로그램/';
  // 빈칸이면 그 AI 프로그램이 정한 기본 모델로 일한다. 다른 모델 이름은 직접 적어도 된다
  const AIS = { 클로드: ['', 'opus', 'sonnet', 'haiku'], 제미나이: [''], 챗GPT: [''] };
  const EFF = { 클로드: ['', 'low', 'medium', 'high', 'xhigh', 'max'], 제미나이: ['', 'low', 'medium', 'high', 'xhigh'], 챗GPT: ['', 'low', 'medium', 'high', 'xhigh'] };
  const SHORT = { 클로드: 'Claude', 제미나이: 'Gemini', 챗GPT: 'ChatGPT' };
  const C = () => (typeof COMPANY !== 'undefined' ? COMPANY : window.COMPANY) || { 팀: [] };
  const SEC = () => (C().비서 && C().비서.이름) || '비서', done = () => C().단계 === '완공';
  let B = null, HAVE = null; // HAVE = 이 컴퓨터에 깔린 AI

  const css = `
  #aiteam-chatbtn{position:fixed;right:100px;bottom:18px;z-index:9999;padding:10px 16px;border-radius:22px;border:0;background:#13a36b;color:#fff;font-size:15px;cursor:pointer;box-shadow:0 2px 8px #0003}
  #aiteam-btn{position:fixed;right:18px;bottom:18px;z-index:9999;padding:10px 16px;border-radius:22px;border:0;background:#2b5cff;color:#fff;font-size:15px;cursor:pointer;box-shadow:0 2px 8px #0003}
  .aiteam-card{position:fixed;z-index:9999;display:none;flex-direction:column;gap:8px;padding:14px;border-radius:12px;background:#fff;color:#222;box-shadow:0 4px 20px #0004;font-size:14px;max-height:72vh;overflow:auto}
  #aiteam-box{right:18px;bottom:68px;width:390px;height:auto;max-height:380px}
  #aiteam-log{max-height:150px;overflow:auto}
  #aiteam-edit{left:50%;top:50%;transform:translate(-50%,-50%);width:300px;z-index:10003}
  .aiteam-card>*{flex-shrink:0}
  .aiteam-card textarea{width:100%;height:80px;min-height:80px;resize:vertical;box-sizing:border-box;font:inherit;padding:6px}
  .aiteam-card button{padding:7px;border:0;border-radius:6px;background:#2b5cff;color:#fff;cursor:pointer}
  .aiteam-card button.gray{background:#888}
  .aiteam-card button.mic-on{background:#d93025}
  .aiteam-card select,.aiteam-card input{font:inherit;padding:4px;width:100%;box-sizing:border-box}
  .aiteam-card .row{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #eee;cursor:pointer}
  .aiteam-card small{color:#666}
  #aiteam-log{white-space:pre-wrap;line-height:1.45}
  #aiteam-log b{color:#2b5cff}
  #aiteam-log .ord{padding:2px 8px;font-size:.85em}
  .nametag.aiteam-tag{pointer-events:auto;cursor:pointer;text-align:center}
  .aiteam-brain{display:block;font-size:.72em;opacity:.85;margin-top:.15em}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  document.body.insertAdjacentHTML('beforeend', `
    <button id="aiteam-btn">명령</button>
    <button id="aiteam-chatbtn" title="그릴미처럼 여러 번 주고받는 대화">💬 대화</button>
    <div id="aiteam-box" class="aiteam-card">
      <div style="display:flex;align-items:center;gap:6px"><b>명령</b> <small style="flex:1">비서에게 · Enter 보내기 · Shift+Enter 줄바꿈</small><button id="aiteam-boxx" class="gray" style="padding:3px 8px">닫기</button></div>
      <div id="aiteam-restart" style="display:none;padding:6px 8px;border-radius:6px;background:#fff3cd;border:1px solid #f0ad4e;color:#664d03;font-size:12px">🔄 도우미 파일이 업데이트됐습니다. <b>서버실행</b>을 다시 실행해 주십시오.</div>
      <textarea id="aiteam-text" placeholder="예: 이번 주 블로그 글 주제 세 개를 뽑아 줘"></textarea>
      <label style="display:flex;align-items:center;gap:5px;font-size:12px;cursor:pointer" title="큰 일일 때 임시 전문가 2~3명을 동시에 불러 빨리 끝내고 바로 해산합니다"><input type="checkbox" id="aiteam-crunch" style="width:auto"> 🔥 알바 고용 (크런치 모드)</label>
      <div style="display:flex;gap:6px"><button id="aiteam-mic" title="계속 듣기 켜기/끄기 (크롬 음성 인식)">🎤 말하기</button><button id="aiteam-send" style="flex:1">보내기</button></div>
      <div style="display:flex;gap:6px"><button id="aiteam-brainbtn" class="gray" style="flex:1" title="클로드·챗GPT·제미나이 중 무엇으로 일할지 고릅니다">🧠 두뇌 바꾸기</button><button id="aiteam-featbtn" class="gray" style="flex:1" title="구글 시트·드라이브·문서·슬라이드 등 연결 기능을 켜고 끕니다">🔧 기능·권한</button></div>
      <button id="aiteam-flowbtn" class="gray" title="카드와 화살표로 업무 흐름을 그려 순서·병렬 실행합니다">🔀 업무흐름도</button>
      <div id="aiteam-log"></div>
    </div>
    <div id="aiteam-edit" class="aiteam-card"></div>`);
  const $ = id => document.getElementById(id);
  // index.html의 단축키가 글자를 가로채지 않게: 우리 창 안의 키 입력은 밖으로 안 보낸다
  ['aiteam-box', 'aiteam-edit'].forEach(id => ['keydown', 'keyup', 'keypress'].forEach(t => $(id).addEventListener(t, e => e.stopPropagation())));
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ── 두뇌 정하기: 직접 > 팀기본값 > 역할규칙 > 회사기본값 (도우미.py resolve 와 같은 규칙)
  function people() {
    const m = {};
    (C().팀 || []).forEach(t => (t.직원 || []).forEach(e => m[e.이름] = { 팀: t.이름, 역할: e.역할 || '' }));
    if (C().비서) m[C().비서.이름] = { 팀: '비서실', 역할: C().비서.역할 || '' };
    return m;
  }
  function resolve(name) {
    const p = people()[name] || { 팀: '', 역할: '' };
    if (B.직원 && B.직원[name]) return [B.직원[name], '직접 정함'];
    if (B.팀기본값 && B.팀기본값[p.팀]) return [B.팀기본값[p.팀], p.팀 + ' 기본값'];
    for (const r of B.역할규칙 || []) if (new RegExp(r.말).test(p.역할)) return [r, `역할 '${p.역할}' 규칙`];
    return [B.회사기본값, '회사 기본값'];
  }
  const label = b => b ? [SHORT[b.ai] || b.ai, b.모델, b.노력].filter(Boolean).join('·') : '';

  // ── 이름표에 두뇌 붙이기 (index.html이 이름표를 새로 만들 때마다)
  let tagRaf = 0;
  function tagAll() {
    if (!B) return;
    const map = people();
    document.querySelectorAll('.nametag').forEach(el => {
      const name = (el.dataset.aiName || el.firstChild?.textContent || '').replace(/\(.*\)$/, '').trim();
      if (!map[name]) return;
      el.dataset.aiName = name;
      el.classList.add('aiteam-tag');
      let s = el.querySelector('.aiteam-brain');
      if (!s) { s = document.createElement('span'); s.className = 'aiteam-brain'; el.appendChild(s); el.onclick = e => { e.stopPropagation(); edit('직원', name); }; }
      const [b, why] = resolve(name), t = label(b);
      if (s.textContent !== t) s.textContent = t; // 같으면 건드리지 않아야 감시가 끝없이 돌지 않는다
      el.title = `${name} 두뇌: ${t} (${why}) — 눌러서 바꾸기`;
    });
  }
  const scheduleTagAll = () => { if (!tagRaf) tagRaf = requestAnimationFrame(() => { tagRaf = 0; tagAll(); }); };
  new MutationObserver(scheduleTagAll).observe(document.body, { childList: true, subtree: true });

  // ── 두뇌 바꾸는 작은 창. kind: 직원|팀|회사
  function edit(kind, key) {
    const cur = kind === '직원' ? resolve(key) : kind === '팀' ? [B.팀기본값[key], ''] : [B.회사기본값, ''];
    const own = kind === '직원' ? B.직원[key] : kind === '팀' ? B.팀기본값[key] : B.회사기본값;
    let v = cur[0] || B.회사기본값;
    const title = kind === '직원' ? `${key} <small>${esc(people()[key]?.팀)} · ${esc(people()[key]?.역할)}</small>` : kind === '팀' ? `${key} 기본 두뇌` : '회사 기본 두뇌';
    const box = $('aiteam-edit');
    box.innerHTML = `<div><b>${kind === '직원' ? esc(key) : esc(title)}</b>${kind === '직원' ? ' ' + title.slice(key.length) : ''}</div>
      <div><small>지금: ${esc(label(v)) || '없음'}${cur[1] ? ' (' + esc(cur[1]) + ')' : ''}</small></div>
      ${kind !== '회사' ? `<label><input type="checkbox" id="aiteam-auto" style="width:auto" ${own ? '' : 'checked'}> ${kind === '직원' ? '자동 (역할·팀·회사 기본값 따르기)' : '따로 정하지 않음 (회사 기본값)'}</label>` : ''}
      <label>AI <select id="aiteam-ai">${Object.keys(AIS).map(a => `<option ${a === v.ai ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
      <label>모델 <input id="aiteam-model" list="aiteam-models" value="${esc(v.모델)}"><datalist id="aiteam-models"></datalist></label>
      <label>노력 <select id="aiteam-eff"></select></label>
      <div style="display:flex;gap:6px"><button id="aiteam-save" style="flex:1">저장</button><button class="gray" id="aiteam-cancel">닫기</button></div>
      <div id="aiteam-msg"></div>`;
    const fill = keep => {
      const ai = $('aiteam-ai').value;
      $('aiteam-models').innerHTML = AIS[ai].map(m => `<option value="${m}">`).join('');
      if (!keep) $('aiteam-model').value = AIS[ai][0];
      // 제미나이 모델 이름 끝에 노력(-high 등)이 붙어 있으면 노력 칸은 비운다(겹치면 오류)
      if (ai === '제미나이' && /(?:-(low|medium|high|xhigh)$|orchestrator)/.test($('aiteam-model').value)) v = Object.assign({}, v, { 노력: '' });
      $('aiteam-eff').innerHTML = EFF[ai].map(e => `<option ${e === v.노력 ? 'selected' : ''} value="${e}">${e || '(없음)'}</option>`).join('');
    };
    const lock = () => { const a = $('aiteam-auto')?.checked; ['aiteam-ai', 'aiteam-model', 'aiteam-eff'].forEach(id => $(id).disabled = !!a); };
    fill(true); lock();
    $('aiteam-ai').onchange = () => fill(false);
    if ($('aiteam-auto')) $('aiteam-auto').onchange = lock;
    $('aiteam-cancel').onclick = () => box.style.display = 'none';
    $('aiteam-save').onclick = async () => {
      const value = $('aiteam-auto')?.checked ? null : { ai: $('aiteam-ai').value, 모델: $('aiteam-model').value.trim(), 노력: $('aiteam-eff').value };
      if (value && value.ai === '제미나이' && /(?:-(low|medium|high|xhigh)$|orchestrator)/.test(value.모델)) value.노력 = '';
      try {
        const r = await fetch(API + 'brain', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ kind, key, value }) });
        const j = await r.json();
        if (!r.ok) return $('aiteam-msg').textContent = j.error;
        B = j.brain; tagAll(); drawBrains(); box.style.display = 'none';
      } catch (e) { $('aiteam-msg').textContent = OFF; }
    };
    box.style.display = 'flex';
  }


  // ── 지시 보내기·진행 보기
  const OFF = '도우미가 꺼져 있습니다. 회사 폴더의 서버실행을 더블클릭해 주십시오.';
  let timer, stopBoxMic = () => {}, stopChatMic = () => {};
  function openBox(showOn) {
    const b = $('aiteam-box');
    const on = showOn !== undefined ? showOn : b.style.display !== 'flex';
    if (on && !done()) return window.aiteamChat(cur); // 회사를 차리는 동안은 대화 창으로
    if (on) {
      if ($('aiteam-chat')) { $('aiteam-chat').style.display = 'none'; stopChatMic(); }
      b.style.display = 'flex'; poll(); $('aiteam-text').focus();
    } else {
      b.style.display = 'none'; stopBoxMic();
    }
  }
  $('aiteam-btn').onclick = () => openBox();
  $('aiteam-boxx').onclick = () => openBox(false);
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if ($('aiteam-box').style.display === 'flex') return;
    e.preventDefault(); openBox(true);
  });
  $('aiteam-send').onclick = () => sendOrder();
  async function sendOrder() {
    const text = $('aiteam-text').value.trim();
    if (!text) return;
    const crunch = !!$('aiteam-crunch')?.checked;
    $('aiteam-text').value = ''; // 바로 비워야 이어서 다음 명령을 쓸 수 있다
    if (/^\s*\/?(grill[- ]?me|그릴\s?미)/i.test(text)) { window.aiteamChat(null, text); return; } // 이어지는 대화는 대화 창으로
    try {
      // text/plain 으로 보내야 브라우저가 미리 묻기(preflight) 없이 바로 보낸다
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(crunch ? { text, crunch: true } : { text }) });
      const j = await r.json();
      if (!r.ok) { $('aiteam-text').value = text; return show(j.error); }
      if (crunch && $('aiteam-crunch')) $('aiteam-crunch').checked = false;
      poll();
    } catch (e) { $('aiteam-text').value = text; show(OFF); }
  }
  // 🎤 크롬 음성 인식(계속 대기 모드): 한 번 켜면 끄기 전까지 계속 들으며 말한 내용을 칸에 채운다
  function setupMic(btnId, taId, onErr) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, btn = $(btnId), ta = $(taId);
    if (!SR) { btn.disabled = true; btn.title = '이 브라우저는 음성 인식이 안 됩니다(크롬에서 열어 주십시오)'; return () => {}; }
    let on = false, rec = null, interim = '', restartTimer = null;
    const resetBtn = () => { btn.textContent = '🎤 말하기'; btn.classList.remove('mic-on'); };
    const stop = () => {
      on = false; clearTimeout(restartTimer);
      if (rec) { try { rec.stop(); } catch (e) {} }
      rec = null; interim = ''; resetBtn();
    };
    function start() {
      if (!on) return;
      rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = true;
      interim = '';
      rec.onresult = e => {
        let curVal = ta.value;
        if (interim && curVal.endsWith(interim)) curVal = curVal.slice(0, -interim.length);
        let fin = '', int = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) fin += t;
          else int += t;
        }
        if (fin) curVal = (curVal && !/\s$/.test(curVal) ? curVal.trimEnd() + ' ' : curVal) + fin.trimStart();
        interim = int ? (curVal && !/\s$/.test(curVal) ? ' ' : '') + int.trimStart() : '';
        ta.value = curVal + interim;
      };
      rec.onerror = e => {
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        const msg = e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? '마이크가 막혀 있습니다. 주소창 왼쪽 자물쇠에서 마이크를 허용해 주십시오.'
          : '음성 인식이 멈췄습니다 (' + e.error + ').';
        stop(); onErr(msg);
      };
      rec.onend = () => {
        rec = null; interim = '';
        if (on) restartTimer = setTimeout(start, 200);
        else { resetBtn(); ta.focus(); }
      };
      try {
        rec.start(); btn.textContent = '⏺ 계속 듣는 중… (누르면 끔)'; btn.classList.add('mic-on');
      } catch (e) { stop(); }
    }
    btn.onclick = () => { if (on) stop(); else { on = true; start(); } };
    return stop;
  }
  stopBoxMic = setupMic('aiteam-mic', 'aiteam-text', show);
  $('aiteam-text').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('aiteam-send').click(); } });
  function show(msg) { $('aiteam-log').innerHTML = `<div>${esc(msg)}</div>` + $('aiteam-log').innerHTML; }
  // ⏹ 멈춤 · ▶ 이어하기
  $('aiteam-log').addEventListener('click', async e => {
    const b = e.target.closest('button.ord'); if (!b) return;
    b.disabled = true;
    try {
      const r = await fetch(API + b.dataset.do, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: b.dataset.id }) });
      const j = await r.json(); await poll();
      if (!r.ok) show(j.error);
    } catch (x) { show(OFF); }
  });
  async function poll() {
    clearTimeout(timer);
    try {
      const s = await (await fetch(API)).json();
      B = s.brain; HAVE = s.설치; tagAll();
      if ($('aiteam-restart')) $('aiteam-restart').style.display = s.needRestart ? 'block' : 'none';
      // 대표님 명령만 보여 준다(일하는 과정은 건물 화면과 기록에서 본다)
      const mark = { 대기: '⏳ 대기', '하는 중': '🔄 하는 중', 끝: '✅ 끝', '일부 실패': '⚠ 일부 실패', '멈추는 중': '⏹ 멈추는 중', 멈춤: '⏹ 멈춤', 끊김: '🔌 도우미가 꺼져서 끊김' };
      const act = x => !x.id ? '' : ['대기', '하는 중'].includes(x.상태) ? ` <button class="gray ord" data-do="stop" data-id="${esc(x.id)}">⏹ 멈춤</button>` : ['멈춤', '끊김'].includes(x.상태) ? ` <button class="ord" data-do="resume" data-id="${esc(x.id)}">${x.한도 ? '▶ 이번만 넘겨서 이어하기' : '▶ 이어하기'}</button>` : '';
      const day = x => (x.크런치 ? '🔥 ' : '') + (x.스스로 ? '🌅 ' : '') + (x.날짜 && x.날짜 !== new Date().toLocaleDateString('sv') ? x.날짜.slice(5).replace('-', '/') + ' ' : '');
      $('aiteam-log').innerHTML = (s.orders || []).slice().sort((a, b) => ((a.날짜 || '') + a.at).localeCompare((b.날짜 || '') + b.at)).reverse().map(x => `<div><small>${esc(day(x) + x.at)} · ${x.한도 ? '🔋 ' + esc(x.한도) + ' 오늘 한도를 다 써서 멈춤' : x.기다림 && x.상태 === '하는 중' ? '⏳ ' + esc(x.기다림) : mark[x.상태] || esc(x.상태)}${x.검수 ? ' · 🔍 ' + esc(x.검수) : ''}</small>${act(x)}\n${esc(x.text)}</div>`).join('<hr>') || '아직 보낸 명령이 없습니다.';
      if (s.running) timer = setTimeout(poll, 3000);
    } catch (e) { show(OFF); }
  }


  // ── 💬 이어지는 대화(쓰레드). 그릴미처럼 여러 번 주고받는 일. 대화마다 세션 하나를 이어 쓴다
  document.head.insertAdjacentHTML('beforeend', `<style>
  #aiteam-chat{right:18px;bottom:68px;z-index:10001;width:430px;height:520px;max-height:80vh;overflow:hidden}
  #aiteam-chat .top{display:flex;gap:6px;align-items:center}#aiteam-chat .top select{flex:1}
  #aiteam-msgs{flex:1 1 auto !important;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:4px;background:#f4f5f8;border-radius:8px;min-height:0}
  #aiteam-msgs div{max-width:85%;padding:6px 9px;border-radius:10px;white-space:pre-wrap;line-height:1.45}
  #aiteam-msgs .me{align-self:flex-end;background:#2b5cff;color:#fff}#aiteam-msgs .ai{align-self:flex-start;background:#fff;border:1px solid #ddd}
  #aiteam-msgs .me .flink{color:#fff}#aiteam-msgs .ai .flink{color:#2b5cff}
  #aiteam-msgs small{display:block;font-size:.75em;opacity:.7}#aiteam-msgs .me small{color:#fff;opacity:.85}
  #aiteam-chat textarea{height:56px;min-height:56px}
  @media (max-width:900px){#aiteam-chat{right:18px;bottom:68px;width:calc(100vw - 36px)}}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="aiteam-chat" class="aiteam-card">
    <div class="top"><b>💬 대화</b><select id="aiteam-chats"></select><button id="aiteam-new" title="새 대화">＋ 새 대화</button><button id="aiteam-chatx" class="gray">닫기</button></div>
    <div id="aiteam-msgs"></div>
    <textarea id="aiteam-say" placeholder="비서에게 말하기 · Enter 보내기 (예: 그릴미, 새 상품 계획)"></textarea>
    <div style="display:flex;gap:6px"><button id="aiteam-chat-mic" title="계속 듣기 켜기/끄기 (크롬 음성 인식)">🎤 말하기</button><button id="aiteam-chat-send" style="flex:1">보내기</button></div></div>`);
  ['keydown', 'keyup', 'keypress'].forEach(t => $('aiteam-chat').addEventListener(t, e => e.stopPropagation()));
  let cur = null, ctimer = null;
  async function drawChats() {
    try {
      const list = await (await fetch(API + 'chats')).json();
      $('aiteam-chats').innerHTML = '<option value="">— 새 대화 —</option>' + list.map(c => `<option value="${esc(c.id)}">${esc(c.시각)} ${esc(c.제목)}${c.상태 === '생각 중' ? ' 💭' : ''}</option>`).join('');
      $('aiteam-chats').value = cur || '';
    } catch (e) { }
  }
  async function drawMsgs() {
    clearTimeout(ctimer);
    const box = $('aiteam-msgs'); $('aiteam-say').placeholder = done() ? SEC() + '에게 말하기 · Enter 보내기 (예: 그릴미, 새 상품 계획)' : '여기에 답하기 · Enter 보내기 (모르면 패스)';
    if (!cur) { box.innerHTML = `<small style="color:#888">${done() ? '새 대화를 시작합니다. 첫 말에 "그릴미"를 넣으면 질문을 하나씩 받습니다.' : '"회사 차리자"라고 말하면 현장 소장이 질문을 하나씩 합니다. 차리던 중이면 "이어서 하자"라고 하십시오.'}</small>`; return; }
    try {
      const c = await (await fetch(API + 'chat?id=' + cur)).json();
      const end = box.scrollTop + box.clientHeight >= box.scrollHeight - 20;
      box.innerHTML = '';
      (c.말 || []).forEach(m => {
        const d = document.createElement('div'); d.className = m.누가 === '대표' ? 'me' : 'ai';
        const sm = document.createElement('small'); sm.textContent = `${m.누가 === '대표' ? C().대표 || '대표님' : m.누가} ${m.시각 || ''}`;
        const bd = document.createElement('span');
        if (typeof window.linkText === 'function') window.linkText(bd, m.말, m.누가);
        else bd.textContent = m.말 || '';
        d.append(sm, bd); box.appendChild(d);
      });
      if (c.상태 === '생각 중') box.insertAdjacentHTML('beforeend', `<div class="ai"><small>${esc(done() ? SEC() : '현장 소장')} ✍️</small>${c.쓰는중 ? esc(c.쓰는중) : '💭 생각하는 중…'}</div>`);
      if (end) box.scrollTop = box.scrollHeight;
      if (c.상태 === '생각 중') ctimer = setTimeout(drawMsgs, 700); else drawChats();
    } catch (e) { box.innerHTML = `<small>${esc(OFF)}</small>`; }
  }
  async function say(text) {
    try {
      const r = await fetch(API + 'chat', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: cur, text }) });
      const j = await r.json();
      if (!r.ok) { $('aiteam-say').value = text; return alert(j.error); }
      cur = j.id; await drawChats(); drawMsgs(); setTimeout(() => $('aiteam-msgs').scrollTop = 1e9, 50);
    } catch (e) { $('aiteam-say').value = text; alert(OFF); }
  }
  window.aiteamChat = (id, first) => { openBox(false); $('aiteam-chat').style.display = 'flex'; cur = id; drawChats(); drawMsgs(); if (first) say(first); $('aiteam-say').focus(); };
  $('aiteam-chatbtn').onclick = () => { const w = $('aiteam-chat'); if (w.style.display === 'flex') { w.style.display = 'none'; stopChatMic(); clearTimeout(ctimer); } else window.aiteamChat(cur); };
  $('aiteam-new').onclick = () => { cur = null; drawChats(); drawMsgs(); $('aiteam-say').focus(); };
  $('aiteam-chatx').onclick = () => { $('aiteam-chat').style.display = 'none'; stopChatMic(); clearTimeout(ctimer); };
  $('aiteam-chats').onchange = e => { cur = e.target.value || null; drawMsgs(); };
  $('aiteam-chat-send').onclick = () => { const t = $('aiteam-say').value.trim(); if (t) { $('aiteam-say').value = ''; say(t); } };
  $('aiteam-say').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('aiteam-chat-send').click(); } });
  stopChatMic = setupMic('aiteam-chat-mic', 'aiteam-say', msg => alert(msg));

  // ── 대표실 모니터: AI 사용량. 누르면 자세히
  document.head.insertAdjacentHTML('beforeend', `<style>
  #aiteam-mon{position:absolute;left:4%;top:20%;z-index:2;width:15%;min-width:118px;padding:.4em .5em;border:3px solid #333;border-radius:4px;background:#0b1d12;color:#7dff9a;font:11px/1.35 monospace;cursor:pointer;box-shadow:0 3px 0 #222;display:none}
  #aiteam-mon b{color:#fff;font-weight:normal}
  #aiteam-mon .mon-conc{margin-top:4px;padding-top:3px;border-top:1px dashed #2a5}#aiteam-mon .mon-conc button{font:11px monospace;padding:0 4px;margin:1px 0;background:#244;color:#7dff9a;border:1px solid #2a5;cursor:pointer}
  #aiteam-mon i{display:block;height:4px;background:#244;margin:1px 0 3px}#aiteam-mon i span{display:block;height:100%;background:#7dff9a}
  #aiteam-workmon{position:absolute;left:4%;bottom:8%;z-index:2;width:24%;min-width:155px;max-height:36%;overflow:auto;padding:.4em .5em;border:3px solid #333;border-radius:4px;background:#0b1d12;color:#7dff9a;font:11px/1.35 monospace;cursor:pointer;box-shadow:0 3px 0 #222;display:none}
  #aiteam-workmon b{color:#fff;font-weight:normal}
  #aiteam-workmon .wm-row{margin-top:3px;padding-top:3px;border-top:1px dashed #2a5;word-break:break-word}
  #aiteam-usage{left:50%;top:50%;transform:translate(-50%,-50%);width:340px;z-index:10000}</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="aiteam-usage" class="aiteam-card"></div>`);
  const mon = document.createElement('div'); mon.id = 'aiteam-mon'; mon.title = 'AI 사용량 — 눌러서 자세히';
  const workMon = document.createElement('div'); workMon.id = 'aiteam-workmon'; workMon.title = '지금 일하는 직원 — 눌러서 명령 창 열기';
  let U; // undefined = 읽는 중, null = 도우미 꺼짐
  const when = t => { const d = new Date(t); return isNaN(d) ? t : d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const low = arr => (arr || []).filter(x => x['남은%'] !== undefined).reduce((m, x) => Math.min(m, x['남은%']), 100);
  const total = () => (B && B.동시전체) || 2; // 모두 합쳐 한 번에 하는 일
  function concButtons(box) {
    box.querySelectorAll('button[data-d]').forEach(btn => btn.onclick = async e => {
      e.stopPropagation();
      const k = btn.dataset.ai, value = Object.assign({ 클로드: 1, 제미나이: 1, 챗GPT: 1 }, (B && B.동시처리) || {}, { 전체: total() });
      value[k] = Math.max(1, Math.min(k === '전체' ? 9 : 5, (value[k] || 1) + +btn.dataset.d));
      try { const r = await fetch(API + 'brain', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ kind: '동시', value }) }); B = (await r.json()).brain || B; } catch (x) { }
      drawMon(); if (box !== mon) box.querySelector('.total').textContent = total() + '개';
    });
  }
  function drawMon() {
    if (!U) { mon.innerHTML = '🖥 AI 사용량<br><small>' + (U === null ? '도우미 꺼짐<br>눌러서 켜기' : '읽는 중…') + '</small>'; return; }
    const bar = (n, v) => `<b>${n}</b> ${v}%<i><span style="width:${v}%"></span></i>`;
    const has = a => !HAVE || HAVE.includes(a), left = (a, n) => !has(a) ? '' : (U[a] || []).some(x => x['남은%'] !== undefined) ? bar(n, low(U[a])) : `<b>${n}</b> 아직 모름<br>`;
    mon.innerHTML = '🖥 남은 양<br>' + left('제미나이', 'Gemini') + left('챗GPT', 'ChatGPT') + (has('클로드') ? `<b>Claude</b> 오늘 사용 ${Math.round((U.클로드[0]?.토큰 || 0) / 1000)}k<br><small>(남은 %는 /usage)</small>` : '') +
      '<div class="mon-conc">⚙ 동시 업무<br><b>합쳐서</b> <button data-ai="전체" data-d="-1">−</button> ' + total() + ' <button data-ai="전체" data-d="1">+</button><br>' + Object.keys(AIS).filter(has).map(a => { const n = ((B && B.동시처리) || {})[a] || 1;
        return `<b>${SHORT[a]}</b> <button data-ai="${a}" data-d="-1">−</button> ${n} <button data-ai="${a}" data-d="1">+</button><br>`; }).join('') + '</div>';
    concButtons(mon);
  }
  async function loadUsage() {
    try { U = await (await fetch(API + 'usage')).json(); } catch (e) { U = null; }
    drawMon();
  }
  mon.onclick = e => {
    e.stopPropagation();
    const box = $('aiteam-usage');
    if (U === null) { startHelper(box); return; }
    const rows = (t, arr) => `<div><b>${t}</b></div>` + (arr || []).map(x => `<div class="row"><span>${esc(x.이름)}</span><small>${x['남은%'] !== undefined ? `남은 ${x['남은%']}% · ${esc(when(x.초기화))} 초기화` : x.토큰 !== undefined ? x.토큰.toLocaleString() + ' 토큰' : ''}</small></div>`).join('');
    box.innerHTML = !U ? `<div>${OFF}</div>` :
      rows('제미나이 (안티그래비티 agy)', U.제미나이) + rows(`챗GPT 코덱스 (${esc(U.챗GPT요금제 || '')})`, U.챗GPT) + rows('클로드', U.클로드) +
      `<div><small>${esc(U.확인시각)} 확인 · 코덱스는 마지막 작업 때 값 · 클로드 남은 %는 터미널에서 claude → /usage</small></div>`;
    if (U) box.insertAdjacentHTML('beforeend', `<div class="row" style="cursor:default"><span>⚙ 모두 합쳐 한 번에 하는 일</span><small><button data-ai="전체" data-d="-1">−</button> <b class="total">${total()}개</b> <button data-ai="전체" data-d="1">+</button></small></div>`);
    concButtons(box);
    box.insertAdjacentHTML('beforeend', '<button id="aiteam-usage-brain">🧠 두뇌 바꾸기</button><button id="aiteam-usage-close" class="gray">닫기</button>');
    $('aiteam-usage-brain').onclick = () => { box.style.display = 'none'; openBrains(); };
    $('aiteam-usage-close').onclick = () => box.style.display = 'none';
    box.style.display = 'flex';
  };
  // 도우미가 꺼져 있으면 눌러서 켜기: 8777 화면 서버(프로그램/serve8777.py)가 도우미를 켠다
  async function startHelper(box) {
    box.innerHTML = '<div>서버실행을 시작합니다…</div>'; box.style.display = 'flex';
    let ok = false;
    try { ok = (await fetch(location.origin + '/start-helper', { method: 'POST' })).ok; } catch (e) { }
    for (let i = 0; ok && i < 15 && !U; i++) { await new Promise(r => setTimeout(r, 2000)); await loadUsage(); }
    box.innerHTML = U ? '<div>도우미가 켜졌습니다.</div>' : '<div>자동으로 못 켰습니다. ' + OFF + '</div>';
    box.insertAdjacentHTML('beforeend', '<button id="aiteam-usage-close">닫기</button>');
    $('aiteam-usage-close').onclick = () => box.style.display = 'none';
    if (U) setTimeout(() => box.style.display = 'none', 1500);
  }
  // 대표실을 보고 있을 때만 보인다
  let W; // undefined = 읽는 중, null = 도우미 꺼짐, [] = 대기 중
  let workOrders = [];
  const workText = w => { // 도우미는 일 이름을 40자에서 자른다. 명령 원문 첫 줄을 찾아 더 길게 보여 준다
    const o = workOrders.find(x => String(x.text || '').trim().startsWith(w.일)), t = o ? String(o.text).trim().split('\n')[0] : String(w.일 || '');
    return t.length > 140 ? t.slice(0, 140) + '…' : t;
  };
  function drawWorkMon() {
    workMon.classList.toggle('idle', !W || !W.length);
    if (W === undefined) { workMon.innerHTML = '🖥 일하는 중<br><small>읽는 중…</small>'; return; }
    if (W === null) { workMon.innerHTML = '🖥 일하는 중<br><small>도우미 꺼짐<br>눌러서 켜기</small>'; return; }
    workMon.innerHTML = `🖥 일하는 중 (${W.length})` + (W.length
      ? W.map(w => `<div class="wm-row"><b>${esc(w.직원)}</b> <small>${esc(w.팀)}</small><br>${esc(workText(w))}</div>`).join('')
      : '<br><small>지금 일하는 직원이 없습니다</small>');
  }
  async function loadWork() {
    try { const s = await (await fetch(API)).json(); W = s.working || []; workOrders = s.orders || []; if (String(HAVE) !== String(s.설치)) { HAVE = s.설치; drawMon(); } } catch (e) { W = null; }
    drawWorkMon();
  }
  workMon.onclick = e => { e.stopPropagation(); if (W === null) startHelper($('aiteam-usage')); else openBox(true); };
  setInterval(() => {
    if (document.hidden) return;
    const stage = document.getElementById('iStage'); if (!stage) return;
    const st = stage.classList.contains('ty') && document.getElementById('office-mon') || stage; // 3D 블록·2D 평면도에서는 맨 위 줄로
    if (mon.parentNode !== st) st.appendChild(mon);
    const ws = stage.classList.contains('ty') && stage.nextElementSibling || stage; // 누가 일하는지는 사무실 아래 줄에 잘리지 않게
    if (workMon.parentNode !== ws) ws.appendChild(workMon);
    const on = /대표실/.test(document.title) && getComputedStyle(document.getElementById('inside') || st).display !== 'none';
    if (on && mon.style.display !== 'block') { if (U === undefined) drawMon(); loadUsage(); }
    if (on && workMon.style.display !== 'block') { if (W === undefined) drawWorkMon(); loadWork(); }
    mon.style.display = on ? 'block' : 'none';
    workMon.style.display = on ? 'block' : 'none';
  }, 1000);
  setInterval(() => { if (!document.hidden && mon.style.display === 'block') loadUsage(); }, 5 * 60 * 1000);
  setInterval(() => { if (!document.hidden && workMon.style.display === 'block') loadWork(); }, 2500);

  // ── 🧠 두뇌 바꾸기: 깔린 AI와 로그인 확인, 설치하는 법, 회사 기본 두뇌 고르기
  const HOW = {
    클로드: { 이름: '클로드 (Claude Code)', 요금: '유료(Pro 이상)', 윈도우: 'irm https://claude.ai/install.ps1 | iex', 맥: 'curl -fsSL https://claude.ai/install.sh | bash', 로그인: 'claude auth login', 문서: 'https://code.claude.com/docs/en/setup' },
    챗GPT: { 이름: '챗GPT (Codex)', 요금: 'Plus 이상 권장(무료는 ChatGPT 데스크톱 앱에서)', 윈도우: 'irm https://chatgpt.com/codex/install.ps1 | iex', 맥: 'curl -fsSL https://chatgpt.com/codex/install.sh | sh', 로그인: 'codex login', 문서: 'https://github.com/openai/codex' },
    제미나이: { 이름: '제미나이 (안티그래비티 CLI)', 요금: '구글 계정', 윈도우: 'irm https://antigravity.google/cli/install.ps1 -OutFile install.ps1; powershell -ExecutionPolicy Bypass -File .\\install.ps1; del install.ps1', 맥: '', 로그인: 'agy login', 문서: 'https://antigravity.google/docs/install/?tab=cli' }
  };
  window.aiteamBrains = async () => { try { const r = await fetch(API + 'brains', { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  document.body.insertAdjacentHTML('beforeend', '<div id="aiteam-brains" class="aiteam-card" style="left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,calc(100vw - 24px));box-sizing:border-box;z-index:10002"></div>');
  const bx = $('aiteam-brains');
  ['keydown', 'keyup', 'keypress'].forEach(t => bx.addEventListener(t, e => e.stopPropagation()));
  // 누가 어떤 두뇌로 일할지: 회사 전체 → 팀 → 직원. 고르면 바로 저장된다
  const WORD = { low: '낮음', medium: '보통', high: '높음', xhigh: '아주 높음', max: '최대' }, openTeams = new Set();
  const inName = m => /(?:-(low|medium|high|xhigh)$|orchestrator)/.test(m || ''); // 모델 이름에 노력이 들어 있으면 따로 주지 않는다
  function brainRow(kind, key, name, depth) {
    const own = kind === '회사' ? B.회사기본값 : (kind === '팀' ? B.팀기본값 : B.직원)[key];
    const [b, why] = kind === '직원' ? resolve(key) : own ? [own, ''] : [B.회사기본값, (B.역할규칙 || []).length ? '' : '회사 기본값'];
    const mixed = kind === '팀' && !own && (B.역할규칙 || []).length ? '<option value="-" selected disabled>직원마다</option>' : ''; // 팀을 안 정했고 역할 규칙이 있으면 직원마다 다르다
    const opt = (v, t, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(t)}</option>`;
    const models = [...new Set([...(AIS[b.ai] || ['']), b.모델 || ''])], eff = [...new Set([...(EFF[b.ai] || ['']), '', b.노력 || ''])];
    return `<div class="bw" data-kind="${kind}" data-key="${esc(key)}" style="padding-left:${depth * 14}px"><span class="bn">${name}</span>
      <select data-f="ai" aria-label="AI">${kind === '회사' ? '' : opt('', '↑ ' + (own ? '위 설정 따르기' : why ? `${why} (${SHORT[b.ai] || b.ai})` : '직원 역할대로'), !own)}${Object.keys(AIS).map(a => opt(a, SHORT[a] + (HAVE && !HAVE.includes(a) ? ' (아직 없음)' : ''), own && a === b.ai)).join('')}</select>
      <select data-f="모델" aria-label="모델">${mixed}${models.map(m => opt(m, m || '기본 모델', !mixed && m === (b.모델 || ''))).join('')}${opt('*', '직접 적기…')}</select>
      <select data-f="노력" aria-label="노력 정도" ${inName(b.모델) ? 'disabled title="모델 이름에 노력 정도가 들어 있습니다"' : ''}>${mixed}${eff.map(e => opt(e, '노력 ' + (e ? WORD[e] || e : '기본'), !mixed && e === (b.노력 || ''))).join('')}</select></div>`;
  }
  function drawBrains() {
    const el = $('aiteam-who'); if (!el || !B) return;
    const sec = C().비서 && C().비서.이름;
    el.innerHTML = brainRow('회사', '', '🏢 회사 전체', 0) + (sec ? brainRow('직원', sec, '🙋 ' + esc(sec), 0) : '') + (people().AI코더 ? brainRow('직원', 'AI코더', '💻 AI코더', 0) : '') + (C().팀 || []).map(t => {
      const st = t.직원 || [], n = st.filter(e => B.직원[e.이름]).length, on = openTeams.has(t.이름);
      return brainRow('팀', t.이름, `<button class="gray" data-team="${esc(t.이름)}" aria-expanded="${on}" title="직원 ${on ? '접기' : '펼치기'}">${on ? '▾' : '▸'}</button> ${esc(t.이름)}${n ? ` <small>따로 ${n}명</small>` : ''}`, 0) + (on ? st.map(e => brainRow('직원', e.이름, esc(e.이름) + (e.팀장 ? ' <small>팀장</small>' : ''), 1)).join('') : '');
    }).join('');
    el.querySelectorAll('[data-team]').forEach(b => b.onclick = () => { const t = b.dataset.team; openTeams.has(t) ? openTeams.delete(t) : openTeams.add(t); drawBrains(); });
    el.querySelectorAll('.bw select').forEach(s => s.onchange = async () => {
      const row = s.closest('.bw'), { kind, key } = row.dataset, f = s.dataset.f;
      const now = kind === '회사' ? B.회사기본값 : kind === '팀' ? B.팀기본값[key] || B.회사기본값 : resolve(key)[0];
      let value = { ai: now.ai, 모델: now.모델 || '', 노력: now.노력 || '' };
      if (f === '모델' && s.value === '*') { drawBrains(); return edit(kind, key); }
      if (f === 'ai') value = s.value ? { ai: s.value, 모델: AIS[s.value][0] || '', 노력: '' } : null; else value[f] = s.value;
      if (value && inName(value.모델)) value.노력 = '';
      const say = $('aiteam-who-msg');
      try {
        const r = await fetch(API + 'brain', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ kind, key, value }) }), j = await r.json();
        if (!r.ok) throw Error(j.error);
        B = j.brain; tagAll(); say.textContent = `저장했습니다: ${key || '회사 전체'} → ${value ? label(value) : '위 설정 따르기'}`;
      } catch (e) { say.textContent = e instanceof TypeError ? OFF : e.message; }
      drawBrains();
    });
  }
  document.head.insertAdjacentHTML('beforeend', `<style>#aiteam-who .bw{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr);gap:5px;align-items:center;padding:4px 0;border-bottom:1px solid #eee}#aiteam-who .bn{overflow-wrap:anywhere}#aiteam-who .bn button{padding:1px 7px}#aiteam-who select{min-width:0}@media(max-width:480px){#aiteam-who .bw{grid-template-columns:1fr 1fr}}</style>`);
  async function openBrains() {
    bx.style.display = 'flex'; bx.innerHTML = '<div><b>🧠 두뇌 바꾸기</b></div><div>깔린 AI와 로그인을 확인하는 중입니다…</div>';
    const s = await window.aiteamBrains();
    const cmd = t => `<div style="display:flex;gap:6px"><code style="flex:1;min-width:0;overflow-wrap:anywhere;background:#f0f0f3;padding:6px;border-radius:6px">${esc(t)}</code><button class="gray" data-copy="${esc(t)}">복사</button></div>`;
    bx.innerHTML = '<div><b>🧠 두뇌 바꾸기</b><br><small>회사 기록은 그대로 두고, 일하는 AI만 바꿉니다. 한도가 차면 깔려 있는 다른 AI가 이어받습니다.</small></div>' + (s ? '<div><b>누가 어떤 두뇌로 일할지 정합니다</b><br><small>직원에게 정한 것이 먼저, 그다음 팀, 그다음 회사 전체입니다. ▸를 누르면 직원이 나옵니다. 노력이 높을수록 꼼꼼하지만 느리고 사용량을 더 씁니다.</small></div><div id="aiteam-who"></div><small id="aiteam-who-msg" role="status"></small><b>이 컴퓨터의 AI</b>' : '') + (!s ? `<div>${esc(OFF)}</div>` : Object.entries(HOW).map(([a, h]) => {
      const v = s.AI[a] || {}, now = s.기본.ai === a, step = s.윈도우 ? '시작 메뉴에서 PowerShell을 열고' : '터미널을 열고';
      return `<div style="border:1px solid ${now ? '#2b5cff' : '#ddd'};border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px"><div><b>${esc(h.이름)}</b> <small>${esc(h.요금)} · ${!v.설치 ? '⚪ 아직 없음' : v.로그인 === false ? '🟡 로그인이 필요합니다' : v.로그인 ? '🟢 쓸 수 있습니다' : '🟢 설치됨(로그인은 확인 못 함)'}${now ? ' · 회사 전체 두뇌' : ''}</small></div>` +
        (!v.설치 ? (s.윈도우 || h.맥 ? `<small>1. ${step} 붙여 넣기</small>${cmd(s.윈도우 ? h.윈도우 : h.맥)}` : '<small>1. 아래 공식 안내대로 설치하기</small>') + `<small>2. 창을 새로 열고 로그인하기</small>${cmd(h.로그인)}<small>3. 서버실행을 다시 더블클릭하기 · <a href="${h.문서}" target="_blank" rel="noopener">공식 설치 안내</a></small>`
          : (v.로그인 === false ? `<small>${step} 로그인하기</small>${cmd(h.로그인)}` : '') + '') + '</div>';
    }).join('')) + '<div style="display:flex;gap:6px"><button id="aiteam-brains-re" style="flex:1">다시 확인</button><button id="aiteam-brains-x" class="gray" style="flex:1">닫기</button></div>';
    if (s) { B = s.설정 || B; HAVE = Object.keys(s.AI).filter(a => s.AI[a].설치); tagAll(); drawBrains(); }
    $('aiteam-brains-x').onclick = () => bx.style.display = 'none'; $('aiteam-brains-re').onclick = openBrains;
    bx.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '복사했습니다'; } catch (e) { b.textContent = '직접 복사해 주십시오'; } });
  }
  window.openBrains = openBrains; $('aiteam-brainbtn').onclick = openBrains;

  // ── 🔧 기능·권한 설정: 홈페이지에서 구글 시트·드라이브·문서·슬라이드 등 기능을 바로 켜고 끈다
  const FEAT_INFO = [
    ['구글시트', '📊 구글 시트 읽기·쓰기', '클로드·제미나이 직원이 시트를 읽고 행 추가·수정·수식을 입력합니다(일괄 삭제는 차단).'],
    ['구글드라이브', '📁 구글 드라이브 읽기·쓰기', '파일 검색·읽기·새 파일 생성·수정을 허용합니다(휴지통 삭제·공유 변경은 차단).'],
    ['구글문서', '📄 구글 문서 읽기·쓰기', '구글 문서(Docs)를 읽고 내용을 고칠 수 있습니다.'],
    ['구글슬라이드', '🎞️ 구글 슬라이드 읽기·쓰기', '구글 슬라이드(Slides)를 읽고 편집할 수 있습니다.'],
    ['제미나이_구글CLI', '✨ 제미나이(agy) 구글 CLI 허용', '제미나이 직원이 gsheets·gdrive·gdocs·gslides 명령을 배경 모드에서 직접 씁니다.'],
    ['제미나이_스웜', '🐝 제미나이 크런치에 스웜(/swarm) 쓰기', '제미나이 두뇌로 크런치 모드를 실행할 때 Antigravity /swarm 협업을 먼저 씁니다(실패 시 3알바 병렬로 자동 전환).'],
    ['챗GPT_구글자동위임', '🔁 챗GPT 구글 쓰기 자동 위임', '읽기 전용인 챗GPT에게 구글 시트·드라이브 쓰기를 시키면 클로드가 대신 처리합니다.'],
    ['카카오조회', '🗺️ 카카오 PlayMCP 조회', '지도·기차·조달·유튜브 등 조회 도구를 허용합니다(카톡 발송은 차단).'],
  ];
  document.body.insertAdjacentHTML('beforeend', '<div id="aiteam-feats" class="aiteam-card" style="left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 24px));box-sizing:border-box;z-index:10002"></div>');
  const fx = $('aiteam-feats');
  ['keydown', 'keyup', 'keypress'].forEach(t => fx.addEventListener(t, e => e.stopPropagation()));
  async function openFeats() {
    fx.style.display = 'flex';
    fx.innerHTML = '<div><b>🔧 기능·권한 설정</b></div><div>설정을 불러오는 중입니다…</div>';
    try {
      const s = await (await fetch(API)).json();
      const f = s.features || {};
      const restartNote = s.needRestart ? '<div style="padding:6px 8px;border-radius:6px;background:#fff3cd;border:1px solid #f0ad4e;color:#664d03;font-size:12px">🔄 도우미 파일이 업데이트됐습니다. <b>서버실행</b>을 다시 실행해 주십시오.</div>' : '';
      fx.innerHTML = `<div><b>🔧 기능·권한 설정</b><br><small>켜고 끄면 서버 재시작 없이 다음 명령부터 바로 적용됩니다. 메일 발송·파일 삭제·공유 변경은 늘 차단됩니다.</small></div>${restartNote}` +
        FEAT_INFO.map(([k, title, desc]) => `<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px solid #eee;cursor:pointer"><input type="checkbox" data-feat="${k}" style="width:auto;margin-top:3px" ${f[k] !== false ? 'checked' : ''}><span><b>${title}</b><br><small>${desc}</small></span></label>`).join('') +
        '<small id="aiteam-feat-msg" role="status"></small><button id="aiteam-feats-x" class="gray">닫기</button>';
      $('aiteam-feats-x').onclick = () => fx.style.display = 'none';
      fx.querySelectorAll('input[data-feat]').forEach(cb => cb.onchange = async () => {
        const msg = $('aiteam-feat-msg');
        try {
          const r = await fetch(API + 'brain', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ kind: '기능', value: { [cb.dataset.feat]: cb.checked } }) });
          const j = await r.json();
          if (!r.ok) throw Error(j.error);
          B = j.brain || B;
          msg.textContent = `✅ 저장했습니다: ${cb.dataset.feat} → ${cb.checked ? '켬' : '끔'} (바로 적용됩니다)`;
        } catch (e) { cb.checked = !cb.checked; msg.textContent = e instanceof TypeError ? OFF : '⚠ ' + e.message; }
      });
    } catch (e) {
      fx.innerHTML = `<div><b>🔧 기능·권한 설정</b></div><div>${esc(OFF)}</div><button id="aiteam-feats-x" class="gray">닫기</button>`;
      $('aiteam-feats-x').onclick = () => fx.style.display = 'none';
    }
  }
  window.openFeats = openFeats; $('aiteam-featbtn').onclick = openFeats;
  $('aiteam-flowbtn').onclick = () => window.open(BASE + '흐름도.html', '_blank');

  // 처음: 두뇌설정.js 를 읽어 이름표에 표시 (도우미가 꺼져 있어도 보인다)
  const sc = document.createElement('script');
  sc.src = '메모리/두뇌설정.js?t=' + Date.now();
  sc.onload = () => { B = Object.assign({ 팀기본값: {}, 직원: {}, 역할규칙: [], 회사기본값: { ai: '자동', 모델: '', 노력: '' } }, window.BRAIN); tagAll(); };
  document.head.appendChild(sc);
})();
