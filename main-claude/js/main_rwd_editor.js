/* ==========================================================================
   [미리보기 전용] Claude 수정 요청 도구 - 실서버 반영 금지
   - 화살표 아이콘을 눌러 켰을 때만 요소를 고를 수 있다. 처음에는 꺼져 있어 페이지의 링크·버튼이 평소처럼 눌린다
   - 도구 막대와 'AI로 수정하기' 버튼은 끌어서 옮길 수 있다 (왼쪽 점 손잡이를 두 번 누르면 처음 자리)
   - 고르기 : 페이지의 요소(코너, 버튼, 이미지, 글자 등)를 눌러 바꿀 내용을 적는다. 한 번에 1개만 (다른 요소를 고르면 앞의 것은 빠진다)
   - 지우기 : 고른 요소를 목록에서 뺀다
   - 보내기 : 중간 서버(/server, Vercel)를 거쳐 Claude에게 보내고, 받은 HTML·CSS를 미리보기에 바로 적용한다 (되돌리기 가능)
   - 저장 : 적용한 수정을 GitHub 저장소의 그 페이지 HTML 과 신규 CSS 에 커밋한다 (/server/api/save.js)
   - 저장 기록 : 저장한 기록을 보고 하나씩 되돌린다 (/server/api/history.js)
   - 링크 : 링크(a)를 고르면 말풍선에 링크 칸이 생긴다. 페이지를 고르거나 주소를 넣어 저장하면 common-claude/js/pv_links.js 에 저장 (/server/api/link.js, Claude 를 부르지 않음)
   - API 키·GitHub 토큰은 이 파일에 없다. Vercel 환경 변수에만 있다
   - 쓰는 페이지 : 패션 메인(main_rwd.html), 종합몰 메인(main2_rwd.html). 서버에 페이지 이름을 보내 그 페이지 파일에만 저장한다
     새 페이지에 붙이려면 아래 PAGES 와 server/lib/github.js 의 PAGES 에 한 줄씩 추가
   - 무한 루프 복사본(미리보기 js 가 붙인 [data-loop][aria-hidden="true"])을 골라도 원본 상품을 고른 것으로 저장한다
   ========================================================================== */
(function () {
	'use strict';

	var doc = document, root = doc.documentElement;
	var PAGES = {
		main:  { html: 'main_rwd.html',  css: 'main_rwd_new.css' },
		main2: { html: 'main2_rwd.html', css: 'main2_rwd_new.css' }
	};
	var PAGE = Object.keys(PAGES).filter(function (k) { return location.pathname.split('/').pop() === PAGES[k].html; })[0];
	var HIDDEN = true;      // 수정 도구 숨김 (2026-12-23 디자이너 요청). 다시 쓰려면 false
	if (HIDDEN) return;
	if (!PAGE) return;      // 모르는 페이지에서는 도구를 띄우지 않는다 (다른 페이지 파일에 저장되지 않게)
	var SCOPE = '#contents';
	var CORNER = '#contents .area_lv1';
	// 이 태그 안을 누르면 그 태그 전체를 고른다 (링크 안의 이미지·글자를 눌러도 링크 하나로)
	var UNIT_OUT = 'a, button, label';                                   // 1순위 : 누를 수 있는 단위
	var UNIT_IN = 'h2, h3, h4, p, img, input, select, textarea';         // 2순위
	var UI = '.ced-layer, .ced-bar, .ced-open, .ced-sheet, .pv-switch';
	var KEY = 'ced-closed';
	var st = { on: true, pick: false, anns: [], active: null };

	/* ---------- 아이콘 (아이콘 가이드 : 20px, 선 1.5, 둥근 끝) ---------- */
	function ico(d) {
		return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
	}
	var ICON = {
		select: ico('<path class="ced-fill" d="M5 3.5 16.5 9.6l-5.2 1.7-2.2 5.2L5 3.5Z"/>'),
		del: ico('<path d="M3.5 5.5h13M8 5.5V4h4v1.5M5.5 5.5l.8 10.5h7.4l.8-10.5M8.5 8.5v5M11.5 8.5v5"/>'),
		chevron: ico('<path d="m6 12 4-4 4 4"/>'),
		history: ico('<circle cx="10" cy="10" r="7"/><path d="M10 6v4l2.5 2"/>'),
		close: ico('<path d="m5 5 10 10M15 5 5 15"/>'),
		grip: ico('<path stroke-width="2" d="M8 5.5h0M12 5.5h0M8 10h0M12 10h0M8 14.5h0M12 14.5h0"/>')
	};

	/* ---------- 화면 만들기 ---------- */
	function el(tag, cls, html) {
		var n = doc.createElement(tag);
		if (cls) n.className = cls;
		if (html != null) n.innerHTML = html;
		return n;
	}
	var layer = el('div', 'ced-layer');
	var hover = el('div', 'ced-hover', '<span class="ced-hover__name"></span>'); hover.hidden = true;
	layer.appendChild(hover);

	var bar = el('div', 'ced-bar');
	bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Claude 수정 요청 도구');
	bar.innerHTML =
		'<div class="ced-more" id="cedMore" role="group" aria-label="사이트 설정" hidden></div>' +
		'<span class="ced-grip" title="끌어서 옮기기">' + ICON.grip + '</span>' +
		'<button type="button" class="ced-tool ced-select" aria-label="요소 고르기" title="요소 고르기" aria-pressed="false">' + ICON.select + '</button>' +
		'<button type="button" class="ced-menu" aria-expanded="false" aria-controls="cedMore">사이트 설정' + ICON.chevron + '</button>' +
		'<button type="button" class="ced-tool ced-del" aria-label="고른 요소 빼기" disabled>' + ICON.del + '</button>' +
		'<button type="button" class="ced-send" disabled>보내기</button>' +
		'<button type="button" class="ced-save" hidden>저장</button>' +
		'<button type="button" class="ced-tool ced-history" aria-label="저장 기록" aria-haspopup="dialog">' + ICON.history + '</button>' +
		'<button type="button" class="ced-tool ced-close" aria-label="수정 도구 닫기">' + ICON.close + '</button>';

	var openBtn = el('button', 'ced-open', ICON.select + '<span>AI로 수정하기</span>');
	openBtn.type = 'button'; openBtn.hidden = true;

	var sheet = el('div', 'ced-sheet');
	sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', '보낼 내용 확인'); sheet.hidden = true;

	doc.body.appendChild(layer); doc.body.appendChild(bar);
	doc.body.appendChild(openBtn); doc.body.appendChild(sheet);

	var btnMenu = bar.querySelector('.ced-menu'), more = bar.querySelector('.ced-more');
	var btnPick = bar.querySelector('.ced-select');
	var btnDel = bar.querySelector('.ced-del'), btnSend = bar.querySelector('.ced-send'), btnSave = bar.querySelector('.ced-save');

	/* ---------- 요소 정보 ---------- */
	function rectOf(node) {
		var r = node.getBoundingClientRect();
		return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
	}
	// 누른 곳에서 고를 요소 : 링크·버튼·제목·이미지 등은 그 단위로, 그 밖에는 누른 영역 그대로 (코너 안만)
	function pick(t) {
		if (!t || !t.closest || !t.closest(CORNER) || t.closest(UI)) return null;
		var u = t.closest(UNIT_OUT) || t.closest(UNIT_IN);
		return u && u.closest(CORNER) ? u : t;
	}
	function cornerName(c) {
		if (!c) return '페이지';
		if (!c.hasAttribute('data-ced-name')) c.setAttribute('data-ced-name', cornerLabel(c));   // 처음 이름을 기억 (수정 뒤에도 같은 이름)
		return c.getAttribute('data-ced-name');
	}
	function cornerLabel(c) {
		var h = c.querySelector('.mnBx-title__head h3');
		if (h && h.textContent.trim()) return h.textContent.replace(/\s+/g, ' ').trim();
		if (c.querySelector('.visual-banner.tp-peek')) return '메인 배너';
		if (c.querySelector('.visual-quick')) return '카테고리 바로가기';
		if (c.querySelector('.visual-band')) return '띠배너';
		return c.getAttribute('data-anchor') || '코너';
	}
	var TAG = { a: '링크', button: '버튼', img: '이미지', label: '라벨', h2: '제목', h3: '제목', h4: '제목', p: '문구', ul: '목록', li: '항목', input: '입력창', select: '셀렉트' };
	function elName(n) {
		var c = n.closest(CORNER);
		if (n === c) return cornerName(c) + ' (코너 전체)';
		var txt = (n.getAttribute('aria-label') || n.textContent || n.getAttribute('alt') || '').replace(/\s+/g, ' ').trim();
		if (!txt && n.querySelector) { var im = n.querySelector('img[alt]:not([alt=""])'); if (im) txt = im.alt; }
		if (txt.length > 20) txt = txt.slice(0, 20) + '…';
		var kind = TAG[n.tagName.toLowerCase()] || '영역';
		return cornerName(c) + ' · ' + (txt ? '"' + txt + '" ' : '') + kind;
	}
	// 개발자·Claude가 요소를 다시 찾을 수 있는 경로 : 코너 기준 순서
	function pathOf(n) {
		var parts = [], c = n.closest(CORNER);
		while (n && n !== c && n.nodeType === 1) {
			var i = idxOf(n);
			var cls = n.classList.length ? '.' + n.classList[0] : '';
			parts.unshift(n.tagName.toLowerCase() + cls + ':nth-child(' + i + ')');
			n = n.parentElement;
		}
		return '[data-anchor="' + c.getAttribute('data-anchor') + '"]' + (parts.length ? ' > ' + parts.join(' > ') : '');
	}
	/* 무한 루프 : 앞뒤 복사본은 파일에 없으므로 세지 않는다. 복사본 안의 요소는 원본의 같은 자리로 본다 */
	var CLONE = '[data-loop][aria-hidden="true"]';
	function idxOf(n) {
		if (n.hasAttribute('data-loop')) return +n.getAttribute('data-loop') + 1;
		return [].filter.call(n.parentElement.children, function (k) { return k === n || !k.matches(CLONE); }).indexOf(n) + 1;
	}
	// 같은 상품의 다른 복사본에서 같은 자리에 있는 요소들
	function twinsOf(n) {
		var L = n.closest('[data-loop]'), steps = [];
		if (!L) return [];
		for (var e = n; e !== L; e = e.parentElement) steps.unshift([].indexOf.call(e.parentElement.children, e));
		return [].filter.call(L.parentElement.children, function (k) { return k !== L && k.getAttribute('data-loop') === L.getAttribute('data-loop'); })
			.map(function (k) { return steps.reduce(function (p, i) { return p && p.children[i]; }, k); })
			.filter(function (k) { return k && k.tagName === n.tagName; });
	}
	// 바꾼 요소를 넣기 전에 원래 요소의 루프 표시를 이어 붙인다
	function keepLoop(nodes, before) {
		var hidden = before.closest(CLONE);
		nodes.forEach(function (n) {
			if (n.nodeType !== 1) return;
			if (before.hasAttribute('data-loop')) {
				n.setAttribute('data-loop', before.getAttribute('data-loop'));
				if (before === hidden) n.setAttribute('aria-hidden', 'true');
			}
			if (hidden) [n].concat([].slice.call(n.querySelectorAll('a, button'))).forEach(function (b) { if (b.matches('a, button')) b.setAttribute('tabindex', '-1'); });
		});
		return nodes;
	}
	// 미리보기 스크립트가 바꾸는 글자(남은 시간, 쪽 번호)와 복사본을 뺀 글자 : 화면과 파일의 같은 요소인지 견줄 때 쓴다
	function plain(n) {
		if (n.closest('[data-time], .pg_num')) return '';
		var c = n.cloneNode(true);
		[].forEach.call(c.querySelectorAll(CLONE + ', [data-time], .pg_num'), function (x) { x.remove(); });
		return norm(c.textContent);
	}
	function px(n) { return Math.round(n) + 'px'; }

	/* ---------- 고른 요소 만들기 ---------- */
	function makeAnn(target) {
		var a = { target: target, text: '' };
		a.box = el('div', 'ced-box');
		a.no = el('span', 'ced-no', '<span class="ced-no__n"></span>');
		a.num = a.no.firstChild;
		a.memo = el('span', 'ced-memo'); a.memo.hidden = true;
		a.x = el('button', 'ced-x', ICON.close); a.x.type = 'button'; a.x.hidden = true;     // (번호 뱃지를 쓰지 않아 화면에는 안 보임. 빼기는 도구 막대 휴지통)
		a.no.appendChild(a.x);
		a.x.addEventListener('click', function (e) { e.stopPropagation(); remove(a); });
		a.bubble = el('div', 'ced-bubble',
			'<p class="ced-bubble__name"></p>' +
			'<button type="button" class="ced-bubble__up" aria-label="상위 요소로 넓히기" title="상위 요소로 넓히기"></button>' +
			'<button type="button" class="ced-bubble__down" aria-label="하위 요소로 좁히기" title="하위 요소로 좁히기"></button>' +
			'<input type="text" class="ced-bubble__inp" placeholder="바꿀 내용을 입력하세요" aria-label="변경할 내용">' +
			'<button type="button" class="ced-bubble__ok" aria-label="적기" disabled></button>' +
			'<div class="ced-link" hidden>' +
				'<span class="ced-link__lab">링크</span>' +
				'<select class="ced-link__sel" aria-label="연결할 페이지">' + linkOptions() + '</select>' +
				'<button type="button" class="ced-link__save" disabled>링크 저장</button>' +
				'<input type="text" class="ced-link__url" placeholder="https:// 또는 페이지 경로" aria-label="연결할 주소" hidden>' +
				'<p class="ced-link__msg" hidden></p>' +
			'</div>');
		a.bubble.hidden = true;
		a.lrow = a.bubble.querySelector('.ced-link'); a.lsel = a.bubble.querySelector('.ced-link__sel');
		a.lurl = a.bubble.querySelector('.ced-link__url'); a.lsave = a.bubble.querySelector('.ced-link__save');
		a.lmsg = a.bubble.querySelector('.ced-link__msg');
		a.lsel.addEventListener('change', function () { linkChanged(a); if (a.lsel.value === '@url') a.lurl.focus(); });
		a.lurl.addEventListener('input', function () { linkChanged(a); });
		a.lurl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing && !a.lsave.disabled) { e.preventDefault(); linkSave(a); } });
		a.lsave.addEventListener('click', function () { linkSave(a); });
		a.inp = a.bubble.querySelector('input'); a.ok = a.bubble.querySelector('.ced-bubble__ok');
		a.up = a.bubble.querySelector('.ced-bubble__up'); a.name = a.bubble.querySelector('.ced-bubble__name');
		a.down = a.bubble.querySelector('.ced-bubble__down');
		a.up.addEventListener('click', function () { widen(a); });
		a.down.addEventListener('click', function () { narrow(a); });
		[a.box, a.no, a.memo].forEach(function (n) { n.addEventListener('click', function (e) { e.stopPropagation(); activate(a); }); });
		a.inp.addEventListener('input', function () { a.ok.disabled = !a.inp.value.trim(); });
		a.inp.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && !e.isComposing && a.inp.value.trim()) { e.preventDefault(); confirm(a); }
		});
		a.ok.addEventListener('click', function () { confirm(a); });
		layer.appendChild(a.box); layer.appendChild(a.memo); layer.appendChild(a.bubble);   // 번호 뱃지(a.no)는 화면에 넣지 않는다 (한 번에 1개라 번호 불필요)
		st.anns.push(a); renumber(); place(a); refreshBar();
		return a;
	}

	// 고른 범위를 한 단계 위(부모)로 넓힌다. 코너 전체가 끝
	// 고른 범위를 한 단계 아래로 좁힌다 : 처음 누른 곳(a.origin)을 품은 자식으로. 처음 누른 요소가 끝
	function childToward(a) {
		var o = a.origin;
		if (!o || o === a.target || !a.target.contains(o)) return null;
		for (var n = o; n && n.parentElement !== a.target; n = n.parentElement);
		return n && n.nodeType === 1 ? n : null;
	}
	function narrow(a) {
		var c = childToward(a);
		if (!c) return;
		var dup = st.anns.filter(function (x) { return x !== a && x.target === c; })[0];
		if (dup) { remove(a); activate(dup); return; }
		a.target = c;
		place(a); nameBubble(a);
		a.inp.focus();
	}
	function widen(a) {
		var p = a.target.parentElement;
		if (!p || !p.closest(CORNER)) return;
		var dup = st.anns.filter(function (x) { return x !== a && x.target === p; })[0];
		if (dup) { remove(a); activate(dup); return; }
		a.target = p;
		place(a); nameBubble(a);
		a.inp.focus();
	}
	function nameBubble(a) {
		a.name.textContent = elName(a.target);
		a.up.disabled = a.target === a.target.closest(CORNER);
		a.down.disabled = !childToward(a);
		linkSetup(a);
	}

	/* ---------- 링크 : 고른 요소가 링크(a)이거나 링크를 1개만 품고 있으면 말풍선에 링크 칸을 보여 준다 ---------- */
	var PV = window.pvLinks;
	function linkOptions() {
		if (!PV) return '';
		var h = '<option value="">연결 안 함</option>';
		Object.keys(PV.pages).forEach(function (k) {
			var p = PV.pages[k];
			h += '<option value="' + k + '">' + esc(p.name) + (p.path ? '' : ' (만들기 전)') + '</option>';
		});
		return h + '<option value="@url">주소 직접 입력</option>';
	}
	function linkOf(t) {
		var a = t.closest('a');
		if (!a && t.querySelectorAll) { var as = t.querySelectorAll('a'); if (as.length === 1) a = as[0]; }
		return a && a.closest(CORNER) ? a : null;
	}
	// pv_links.js 에 적을 위치 : 코너 기준 몇 번째 자식 (파일 원본과 같은 위치일 때만)
	function linkSelOf(n) {
		if (!srcOf(n)) return '';
		var loc = locOf(n);
		if (!loc.steps.length) return '';
		return '[data-anchor="' + loc.anchor + '"]' + loc.steps.map(function (s) { return ' > ' + s.tag + ':nth-child(' + s.i + ')'; }).join('');
	}
	function savedOf(sel) { return PV ? PV.saved.filter(function (l) { return l.sel === sel && (l.at || 'main') === PAGE; })[0] : null; }
	function linkSetup(a) {
		var L = PV && linkOf(a.target);
		a.link = L; a.linkSel = L ? linkSelOf(L) : '';
		a.lrow.hidden = !L;
		if (!L) return;
		a.lmsg.hidden = true;
		a.lsel.disabled = a.lurl.disabled = !a.linkSel;
		if (!a.linkSel) {
			a.lmsg.textContent = srcDoc ? '이 링크는 파일에서 위치를 찾지 못해 저장할 수 없습니다.' : '파일을 읽는 중입니다. 잠시 뒤 다시 골라 주세요.';
			a.lmsg.hidden = false; a.lsave.disabled = true; a.lurl.hidden = true;
			return;
		}
		// 지금 연결된 값 : 저장한 링크 → 화면의 주소가 어느 페이지인지 → 그 밖의 주소
		var sv = savedOf(a.linkSel), href = L.getAttribute('href') || '#', page = '', url = '';
		if (sv) { page = sv.page || ''; url = sv.url || ''; }
		else if (href !== '#') {
			Object.keys(PV.pages).forEach(function (k) { if (PV.pages[k].path && PV.url(PV.pages[k].path) === L.href) page = k; });
			if (!page) url = href;
		}
		a.lsel.value = url ? '@url' : page;
		a.lurl.value = url;
		a.linkStart = a.lsel.value + '|' + a.lurl.value;
		linkChanged(a);
	}
	function linkValue(a) {
		var v = a.lsel.value;
		return v === '@url' ? { url: a.lurl.value.trim() } : v ? { page: v } : {};
	}
	function linkChanged(a) {
		var isUrl = a.lsel.value === '@url';
		a.lurl.hidden = !isUrl;
		var same = a.lsel.value + '|' + (isUrl ? a.lurl.value : '') === a.linkStart;
		var removeOnly = !a.lsel.value && !savedOf(a.linkSel);       // 저장한 적 없는 링크를 '연결 안 함' : 할 일 없음
		a.lsave.disabled = same || removeOnly || (isUrl && !a.lurl.value.trim());
		a.lsave.textContent = !a.lsel.value && savedOf(a.linkSel) ? '링크 지우기' : '링크 저장';
	}

	/* 링크 저장 : 암호 확인 → 서버(/api/link)가 pv_links.js 에 커밋 */
	var linkPending = null;
	function linkSave(a) {
		if (!a.link || !a.linkSel || a.lsave.disabled) return;
		var v = linkValue(a), sel = a.linkSel;
		var target = v.page ? PV.pages[v.page].name + ' 페이지' : v.url ? v.url : '연결 안 함 (저장한 링크 지우기)';
		linkPending = { el: a.link, body: { at: PAGE, sel: sel, where: elName(a.link), page: v.page || '', url: v.url || '' } };
		showMsg('링크 저장', '<ol><li><div><b>' + esc(elName(a.link)) + '</b><span>' + esc(target) + '</span></div></li></ol>' +
			'<p class="ced-sheet__note">링크 목록 파일(common-claude/js/pv_links.js)에 바로 저장합니다. 저장 기록에서 되돌릴 수 있습니다.</p>' + passField(),
			'<button type="button" class="ced-sheet__close">닫기</button><button type="button" class="ced-sheet__linkgo is-primary">저장하기</button>');
		(sheet.querySelector('#cedPass') || sheet.querySelector('.ced-sheet__linkgo')).focus();
	}
	function linkDo() {
		if (!linkPending || !readPass()) return;
		var job = linkPending;
		showMsg('링크 저장하는 중…', '<div class="ced-spin" aria-hidden="true"></div>', ' ');
		post(LINK_URL, job.body).then(function (data) {
			linkPending = null;
			PV.saved.length = 0;
			(data.saved || []).forEach(function (l) { PV.saved.push(l); });       // 화면의 목록도 서버와 같게
			var sv = savedOf(job.body.sel);
			[job.el].concat(twinsOf(job.el)).forEach(function (n) { n.setAttribute('href', sv ? PV.hrefOf(sv) || '#' : '#'); });
			if (st.active) linkSetup(st.active);
			var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
			showMsg('링크를 저장했습니다', '<p class="ced-sheet__note">지금 화면에는 바로 걸었습니다. ' + (local
				? '내 컴퓨터 파일은 그대로라, 다른 화면에서도 쓰려면 저장소를 내려받아(pull) 주세요.'
				: 'GitHub 화면 주소에는 1~2분 뒤 반영됩니다.') + (data.pages === false ? ' (화면용 gh-pages 반영은 실패해 따로 올려야 합니다)' : '') + '</p>' +
				'<p class="ced-sheet__msg"><a href="' + esc(data.url) + '" target="_blank" rel="noopener">GitHub에서 바뀐 내용 보기</a></p>');
		}).catch(function (err) {
			showMsg('링크를 저장하지 못했습니다', '<p class="ced-sheet__msg is-error">' + esc(err.message || '연결할 수 없습니다.') + '</p>');
		});
	}

	/* ---------- 배치 ---------- */
	function place(a) {
		var b = rectOf(a.target);
		var x = b.x, y = b.y, w = b.w, h = b.h;
		var noX = Math.max(4, x - 10), noY = Math.max(4, y - 10);
		a.box.style.left = px(x); a.box.style.top = px(y); a.box.style.width = px(w); a.box.style.height = px(h);
		a.no.style.left = px(noX); a.no.style.top = px(noY);
		a.memo.style.left = px(noX); a.memo.style.top = px(noY);
		// 말풍선 : 높은 요소는 안쪽 위, 낮은 요소는 바로 아래
		var bw = Math.min(300, window.innerWidth - 32);
		var bx = h > 360 ? x + 16 : x;
		var by = h > 360 ? y + 16 : y + h + 8;
		bx = Math.min(Math.max(16 + window.scrollX, bx), window.scrollX + window.innerWidth - bw - 16);
		a.bubble.style.left = px(bx); a.bubble.style.top = px(by);
	}
	function placeAll() { st.anns.forEach(place); }
	function renumber() { st.anns.forEach(function (a, i) { a.num.textContent = i + 1; a.x.setAttribute('aria-label', (i + 1) + '번 빼기'); }); }

	/* ---------- 고르기 / 적기 / 빼기 ---------- */
	function activate(a) {
		if (st.active && st.active !== a) deactivate(st.active);
		st.active = a;
		a.box.classList.add('is-active');
		a.bubble.hidden = false; a.memo.hidden = true; a.x.hidden = false; a.no.classList.add('is-active');
		nameBubble(a);
		a.inp.value = a.text; a.ok.disabled = !a.text;
		setTimeout(function () { a.inp.focus(); }, 0);
		refreshBar();
	}
	function deactivate(a) {
		a.box.classList.remove('is-active');
		a.bubble.hidden = true; a.x.hidden = true; a.no.classList.remove('is-active');
		a.memo.textContent = a.text; a.memo.hidden = !a.text;
		if (st.active === a) st.active = null;
		refreshBar();
	}
	function confirm(a) { a.text = a.inp.value.trim(); deactivate(a); }
	function remove(a) {
		['box', 'no', 'memo', 'bubble'].forEach(function (k) { if (a[k].parentNode) a[k].parentNode.removeChild(a[k]); });
		st.anns = st.anns.filter(function (x) { return x !== a; });
		if (st.active === a) st.active = null;
		renumber(); refreshBar();
	}
	function refreshBar() {
		btnDel.disabled = !st.active;
		btnSend.disabled = !st.anns.length;
		var n = typeof unsaved === 'function' ? unsaved().length : 0;
		btnSave.hidden = !n;
		btnSave.textContent = '저장' + (n > 1 ? ' ' + n : '');
		placeTool();   // 저장 버튼이 생기면 막대가 넓어진다
	}

	/* ---------- 열고 닫기 ---------- */
	function setOn(on) {
		st.on = on;
		if (!on) setMore(false);
		setPick(false);   // 열 때마다 고르기는 꺼진 채로 시작
		layer.hidden = !on; bar.hidden = !on; openBtn.hidden = on; sheet.hidden = true;
		hover.hidden = true;
		if (!on && st.active) deactivate(st.active);
		try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch (e) {}
		if (on) placeAll();
		placeTool();
	}
	/* 고르기 켜고 끄기 : 꺼도 이미 고른 요소와 적은 내용은 남는다 */
	function setPick(v) {
		st.pick = v;
		root.classList.toggle('ced-on', v);
		btnPick.setAttribute('aria-pressed', String(v));
		hover.hidden = true;
		if (!v && st.active) deactivate(st.active);
	}

	/* ---------- 끌어서 옮기기 ---------- */
	// 자리는 가운데 x 와 위쪽 y 로 기억한다 (막대와 여는 버튼의 너비가 달라도 같은 자리에 보이게). 없으면 css 의 처음 자리
	var POS_KEY = 'ced-pos', pos = null, drag = null, moved = false;
	try { pos = JSON.parse(localStorage.getItem(POS_KEY)); } catch (e) {}
	if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) pos = null;
	function clamp(v, min, max) { return Math.max(min, Math.min(v, max)); }
	function placeTool() {
		var n = st.on ? bar : openBtn;
		var W = root.clientWidth, H = window.innerHeight;
		if (!pos) {
			[bar, openBtn].forEach(function (b) { b.style.left = b.style.top = b.style.bottom = ''; });
			sheet.style.cssText = '';
			bar.classList.remove('is-below');
			return;
		}
		var half = n.offsetWidth / 2;
		n.style.bottom = 'auto';
		n.style.left = px(clamp(pos.x, half + 8, W - half - 8));
		n.style.top = px(clamp(pos.y, 8, H - n.offsetHeight - 8));
		// 사이트 설정과 확인 창은 막대 위쪽에, 자리가 모자라면 아래쪽에
		var b = n.getBoundingClientRect(), below = H - b.bottom, sh = Math.min(420, W - 32) / 2;
		bar.classList.toggle('is-below', !more.hidden && b.top < more.offsetHeight + 8 && below > b.top);
		sheet.style.left = px(clamp(b.left + b.width / 2, sh + 16, W - sh - 16));
		var up = b.top >= below;
		sheet.style.top = up ? 'auto' : px(b.bottom + 8);
		sheet.style.bottom = up ? px(H - b.top + 8) : 'auto';
		sheet.style.maxHeight = px(Math.min(H * 0.6, (up ? b.top : below) - 24));
	}
	[bar, openBtn].forEach(function (n) {
		n.addEventListener('pointerdown', function (e) {
			moved = false;
			if (e.button || e.target.closest('.ced-more')) return;
			var b = n.getBoundingClientRect();
			drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: b.left + b.width / 2, t: b.top, n: n };
		});
		// 끌고 난 뒤 따라오는 click 은 무시 (버튼 위를 잡고 끌어도 눌리지 않게)
		n.addEventListener('click', function (e) { if (moved) { moved = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
	});
	doc.addEventListener('pointermove', function (e) {
		if (!drag || e.pointerId !== drag.id) return;
		var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
		if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;   // 살짝 흔들린 것은 누르기로 본다
		moved = true;
		drag.n.classList.add('is-drag');
		pos = { x: drag.cx + dx, y: drag.t + dy };
		placeTool();
	});
	function dragEnd(e) {
		if (!drag || e.pointerId !== drag.id) return;
		var n = drag.n; drag = null;
		n.classList.remove('is-drag');
		if (!moved) return;
		var b = n.getBoundingClientRect();
		pos = { x: b.left + b.width / 2, y: b.top };
		try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch (err) {}
	}
	doc.addEventListener('pointerup', dragEnd);
	doc.addEventListener('pointercancel', dragEnd);
	bar.querySelector('.ced-grip').addEventListener('dblclick', function () {
		pos = null;
		try { localStorage.removeItem(POS_KEY); } catch (e) {}
		placeTool();
	});
	window.addEventListener('resize', placeTool);

	/* 사이트 설정 (모서리·썸네일 비율·썸네일 박스) : 미리보기 스크립트가 만든 설정 줄을 도구 막대 위로 옮겨 펼친다.
	   도구를 닫으면 원래 자리(.pv-switch)로 돌려 놓는다 */
	function setMore(open) {
		var home = doc.querySelector('.pv-switch');
		if (open) {
			sheet.hidden = true;
			if (home) [].slice.call(home.querySelectorAll('.pv-switch__row')).forEach(function (r) { more.appendChild(r); });
		} else if (home) {
			[].slice.call(more.querySelectorAll('.pv-switch__row')).forEach(function (r) { home.appendChild(r); });
		}
		more.hidden = !open;
		bar.classList.toggle('is-more', open);
		btnMenu.setAttribute('aria-expanded', String(open));
		placeTool();
	}

	bar.addEventListener('click', function (e) {
		var b = e.target.closest('button'); if (!b) return;
		if (b === btnPick) setPick(!st.pick);
		else if (b === btnDel && st.active) remove(st.active);
		else if (b === btnSend) openSheet();
		else if (b === btnSave) openSave();
		else if (b.classList.contains('ced-history')) openHistory();
		else if (b === btnMenu) setMore(btnMenu.getAttribute('aria-expanded') !== 'true');
		else if (b.classList.contains('ced-close')) setOn(false);
	});
	openBtn.addEventListener('click', function () { setOn(true); });

	/* ---------- 페이지 누르기 ---------- */
	doc.addEventListener('click', function (e) {
		if (!st.on || !st.pick || e.target.closest(UI) || !e.target.closest(SCOPE)) return;
		e.preventDefault(); e.stopPropagation();          // 편집 중에는 링크·탭·슬라이드가 움직이지 않게
		var t = pick(e.target);
		if (!t) { if (st.active) deactivate(st.active); return; }
		var had = st.anns.filter(function (a) { return a.target === t; })[0];
		// 한 번에 1개만 : 다른 요소를 고르면 앞에 고른 요소(적은 내용 포함)는 빠진다
		if (!had) st.anns.slice().forEach(remove);
		var ann = had || makeAnn(t);
		if (e.target.nodeType === 1 && t.contains(e.target)) ann.origin = e.target;   // 처음 누른 곳 : 좁히기의 끝
		activate(ann);
	}, true);

	doc.addEventListener('mousemove', function (e) {
		var t = st.on && st.pick && pick(e.target);
		if (!t) { hover.hidden = true; return; }
		var b = rectOf(t);
		hover.style.left = px(b.x); hover.style.top = px(b.y); hover.style.width = px(b.w); hover.style.height = px(b.h);
		hover.firstChild.textContent = elName(t);
		hover.hidden = false;
	});

	/* ---------- 키보드 ---------- */
	doc.addEventListener('keydown', function (e) {
		if (!st.on) return;
		var typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
		if (e.key === 'Escape') {
			if (!sheet.hidden) sheet.hidden = true;
			else if (st.active) deactivate(st.active);
		} else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && st.active) {
			e.preventDefault(); remove(st.active);
		}
	});

	/* ---------- 보내기 : 보낼 내용 ---------- */
	// 중간 서버 주소 (Vercel Function, 코드는 /server). API 키·GitHub 토큰은 서버에만 있고 이 파일에는 없다
	var ENDPOINT = 'https://std-rwd-claude-edit.vercel.app/api/claude-edit';
	var SAVE_URL = ENDPOINT.replace(/claude-edit$/, 'save');
	var LINK_URL = ENDPOINT.replace(/claude-edit$/, 'link');
	var PASS_KEY = 'ced-pass';
	// 보낼 때마다 한 묶음(step) : { items: [{ live 전·후, src 전·후, loc, beforeText, after }], css, style, requests, saved }
	var undoStack = [];

	/* 파일 원본 : 미리보기 스크립트가 붙인 클래스·움직임 값이 섞이지 않게, Claude에게는 파일 원본 HTML을 보내고 그대로 저장한다 */
	var srcDoc = null;
	fetch(location.href, { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (text) {
		srcDoc = new DOMParser().parseFromString(text, 'text/html');
	}).catch(function () {});

	function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
	// 코너(data-anchor)에서 몇 번째 자식을 따라 내려가는 경로 : 화면과 파일에서 같은 요소를 찾는 데 쓴다
	function locOf(n) {
		var c = n.closest(CORNER), steps = [];
		for (var e = n; e && e !== c; e = e.parentElement) {
			steps.unshift({ tag: e.tagName.toLowerCase(), i: idxOf(e) });
		}
		return { anchor: c.getAttribute('data-anchor'), steps: steps };
	}
	function srcOf(n) {
		if (!srcDoc) return null;
		var loc = locOf(n);
		var e = srcDoc.querySelector('[data-anchor="' + loc.anchor + '"]');
		for (var i = 0; e && i < loc.steps.length; i++) {
			var k = e.children[loc.steps[i].i - 1];
			e = k && k.tagName.toLowerCase() === loc.steps[i].tag ? k : null;
		}
		return e && plain(e) === plain(n) ? e : null;
	}

	function requests() {
		return st.anns.map(function (a, i) {
			var c = a.target.closest(CORNER), src = srcOf(a.target);
			return {
				no: i + 1,
				corner: c.getAttribute('data-anchor'),
				cornerName: cornerName(c),
				element: elName(a.target),
				path: pathOf(a.target),
				html: (src || a.target).outerHTML,
				parent: parentOutline(a.target),
				text: a.text
			};
		});
	}
	window.cedGetRequests = requests;

	// 부모 구조 참고용 : 부모 태그와 형제들의 여는 태그만 (고른 요소 자리는 <!-- 고른 요소 --> 로 표시)
	function parentOutline(n) {
		var p = n.parentElement;
		if (!p || !p.closest(CORNER)) return '';
		var open = function (e) { return e.outerHTML.slice(0, e.outerHTML.indexOf('>') + 1); };
		var kids = [].filter.call(p.children, function (k) { return k === n || !k.matches(CLONE); }).map(function (k) { return k === n ? '  <!-- 고른 요소 -->' : '  ' + open(k) + '…'; });
		return (open(p) + '\n' + kids.join('\n') + '\n</' + p.tagName.toLowerCase() + '>').slice(0, 3000);
	}

	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function getPass() { try { return localStorage.getItem(PASS_KEY) || ''; } catch (e) { return ''; } }
	function setPass(v) { try { v ? localStorage.setItem(PASS_KEY, v) : localStorage.removeItem(PASS_KEY); } catch (e) {} }
	// 암호 : 공개 페이지라 아무나 Claude 요금을 쓰거나 파일을 바꾸지 못하게 서버가 확인한다. 이 브라우저에 한 번만 입력
	function passField() {
		return getPass() ? '' : '<div class="ced-sheet__pass"><label for="cedPass">암호</label><input type="password" id="cedPass" autocomplete="off" placeholder="Vercel에 넣은 EDIT_PASSCODE"></div>' +
			'<p class="ced-sheet__msg">이 브라우저에서 처음 한 번만 입력합니다.</p>';
	}
	function readPass() {
		var inp = sheet.querySelector('#cedPass');
		if (!inp) return true;
		if (!inp.value.trim()) { inp.focus(); return false; }
		setPass(inp.value.trim());
		return true;
	}

	function sheetBtns(html) { return '<div class="ced-sheet__btns">' + html + '</div>'; }
	function openSheet() {
		if (st.active) deactivate(st.active);
		var list = requests();
		var empty = list.filter(function (r) { return !r.text; }).length;
		var html = '<h2>수정 요청 ' + list.length + '개</h2><ol>';
		list.forEach(function (r) {
			html += '<li><div><b>' + esc(r.element) + '</b>' +
				(r.text ? '<span>' + esc(r.text) + '</span>' : '<em>적은 내용 없음</em>') + '</div></li>';
		});
		html += '</ol>';
		if (empty) html += '<p class="ced-sheet__msg is-error">적은 내용이 없습니다. 닫고 고른 요소를 눌러 내용을 적거나, 휴지통 버튼으로 빼 주세요.</p>';
		html += passField();
		html += sheetBtns('<button type="button" class="ced-sheet__close">닫기</button>' +
			'<button type="button" class="ced-sheet__go is-primary"' + (empty ? ' disabled' : '') + '>Claude에게 보내기</button>');
		sheet.innerHTML = html;
		setMore(false);
		sheet.hidden = false;
		var f = sheet.querySelector('#cedPass') || sheet.querySelector('.ced-sheet__go:not([disabled])') || sheet.querySelector('.ced-sheet__close');
		f.focus();
	}

	function showMsg(title, body, btns) {
		sheet.innerHTML = '<h2>' + title + '</h2>' + body + sheetBtns(btns || '<button type="button" class="ced-sheet__close">닫기</button>');
		setMore(false);
		sheet.hidden = false;
	}

	// Claude가 준 HTML을 요소로 바꾼다 : 스크립트와 on* 속성은 빼고 넣는다 (owner : 화면 또는 파일 원본 문서)
	function toNodes(html, owner) {
		var tpl = (owner || doc).createElement('template');
		tpl.innerHTML = String(html).trim();
		tpl.content.querySelectorAll('script').forEach(function (s) { s.remove(); });
		tpl.content.querySelectorAll('*').forEach(function (n) {
			[].slice.call(n.attributes).forEach(function (at) {
				if (/^on/i.test(at.name) || /^\s*javascript:/i.test(at.value)) n.removeAttribute(at.name);
			});
		});
		return [].slice.call(tpl.content.childNodes);
	}
	function serialize(nodes) {
		return nodes.map(function (n) { return n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? esc(n.textContent).replace(/&quot;/g, '"') : ''; }).join('');
	}

	function post(url, body) {
		return fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', 'x-edit-pass': getPass() },
			body: JSON.stringify(body)
		}).then(function (res) {
			return res.json().catch(function () { return {}; }).then(function (data) {
				if (res.status === 401) setPass('');
				if (!res.ok) throw new Error(data.error || ('서버 오류 (' + res.status + ')'));
				return data;
			});
		});
	}

	function send() {
		if (!readPass()) return;
		var list = requests();
		showMsg('Claude가 고치는 중…', '<p class="ced-sheet__note">' + list.length + '개 요소를 보냈습니다. 1분쯤 걸릴 수 있습니다.</p><div class="ced-spin" aria-hidden="true"></div>', ' ');
		btnSend.disabled = true;
		post(ENDPOINT, { page: PAGE, requests: list.map(function (r) { return { no: r.no, element: r.element, path: r.path, html: r.html, parent: r.parent, text: r.text }; }) })
			.then(function (data) {
				if (!data.results) throw new Error('결과가 비어 있습니다.');
				apply(data.results, list);
			}).catch(function (err) {
				refreshBar();
				showMsg('보내지 못했습니다', '<p class="ced-sheet__msg is-error">' + esc(err.message || '연결할 수 없습니다.') + '</p>');
			});
	}

	function apply(results, list) {
		var step = { items: [], css: '', style: null, requests: [], saved: false, unsaveable: 0 }, rows = '';
		results.forEach(function (res) {
			var a = st.anns[res.no - 1];
			if (!a) return;
			var before = a.target, src = srcOf(before), loc = locOf(before);
			var nodes = toNodes(res.html);
			var shown = before;                                  // 결과 창에 이름을 보여 줄 요소 (화면에 붙어 있는 것)
			if (nodes.length && norm(res.html) !== norm((src || before).outerHTML)) {
				shown = nodes.filter(function (n) { return n.nodeType === 1; })[0] || before;
				var it = { liveBefore: before, liveAfter: nodes, loc: loc, after: serialize(nodes) };
				if (src) {
					it.beforeText = norm(src.textContent);
					it.srcBefore = src;
					it.srcAfter = toNodes(it.after, srcDoc);
					src.replaceWith.apply(src, it.srcAfter);
				} else {
					step.unsaveable++;
				}
				it.twins = twinsOf(before).map(function (t) {
					var copy = keepLoop(nodes.map(function (n) { return n.cloneNode(true); }), t);
					t.replaceWith.apply(t, copy);
					return { before: t, after: copy };
				});
				keepLoop(nodes, before);
				before.replaceWith.apply(before, nodes);
				step.items.push(it);
			}
			if (res.css) step.css += '/* ' + norm(elName(shown)) + ' : ' + norm(a.text).slice(0, 60) + ' */\n' + res.css.trim() + '\n';
			step.requests.push({ element: (list[res.no - 1] || {}).element || '', text: a.text });
			rows += '<li><div><b>' + esc(elName(shown)) + '</b><span>' + esc(res.note) + '</span></div></li>';
		});
		if (step.css) {
			step.style = el('style', 'ced-applied');
			step.style.textContent = fixUrls(step.css);
			doc.head.appendChild(step.style);
		}
		if (step.items.length) doc.dispatchEvent(new CustomEvent('ced:change'));   // 미리보기 js 가 붙인 클래스를 다시 붙이게
		var changed = step.items.length || step.css.trim();
		if (changed) undoStack.push(step);
		st.anns.slice().forEach(remove);                    // 보낸 요소는 정리
		placeAll(); refreshBar();
		if (!changed) {                                      // Claude가 그대로 돌려준 경우 : 저장할 것이 없다
			showMsg('바뀐 것이 없습니다', '<p class="ced-sheet__note">Claude가 이 요청은 바꾸지 않았습니다. 아래 이유를 확인해 주세요.</p><ol>' + rows + '</ol>');
			return;
		}
		showMsg('Claude가 바꿨습니다', '<p class="ced-sheet__note">미리보기에만 적용된 상태입니다. 마음에 들면 저장을 눌러 GitHub 파일에 반영하세요.</p><ol>' + rows + '</ol>' +
			(step.unsaveable ? '<p class="ced-sheet__msg is-error">' + step.unsaveable + '개는 파일에서 위치를 찾지 못해 저장할 수 없습니다.</p>' : ''),
			'<button type="button" class="ced-sheet__undo">되돌리기</button><button type="button" class="ced-sheet__close">닫기</button><button type="button" class="ced-sheet__save is-primary">저장</button>');
		window.cedLastCss = step.css;                        // 개발자 확인용
	}

	// Claude는 CSS 파일(css/) 기준 경로(../img/...)로 쓴다. 페이지에 바로 넣으면 기준이 바뀌므로 절대 주소로 고친다
	function fixUrls(css) {
		var base = new URL('css/', location.href);
		return css.replace(/url\((['"]?)([^'")]+)\1\)/g, function (m, q, path) {
			if (/^(data:|https?:|\/)/.test(path)) return m;
			return 'url(' + q + new URL(path, base).href + q + ')';
		});
	}

	function undo() {
		var step = undoStack[undoStack.length - 1];
		if (!step || step.saved) return;
		undoStack.pop();
		step.items.forEach(function (it) {
			[{ before: it.liveBefore, after: it.liveAfter }].concat(it.twins).forEach(function (w) {
				var first = w.after[0];
				if (first && first.parentNode) first.parentNode.insertBefore(w.before, first);
				w.after.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
			});
			if (it.srcBefore) {
				var f = it.srcAfter[0];
				if (f && f.parentNode) f.parentNode.insertBefore(it.srcBefore, f);
				it.srcAfter.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
			}
		});
		if (step.style) step.style.remove();
		sheet.hidden = true;
		placeAll(); refreshBar();
	}

	/* ---------- 저장 : 저장 안 한 묶음을 순서대로 GitHub에 커밋 ---------- */
	function unsaved() { return (undoStack || []).filter(function (s) { return !s.saved; }); }
	function openSave() {
		var list = unsaved();
		if (!list.length) return;
		var n = list.reduce(function (c, s) { return c + s.items.filter(function (it) { return it.srcBefore; }).length; }, 0);
		showMsg('GitHub에 저장', '<p class="ced-sheet__note">Claude가 바꾼 요소 ' + n + '개와 추가 CSS를 저장소(' + PAGES[PAGE].html + ', ' + PAGES[PAGE].css + ')에 바로 반영합니다. 저장한 뒤에는 여기서 되돌릴 수 없습니다(GitHub 기록으로는 되돌릴 수 있음).</p>' + passField(),
			'<button type="button" class="ced-sheet__close">닫기</button><button type="button" class="ced-sheet__dosave is-primary">저장하기</button>');
		(sheet.querySelector('#cedPass') || sheet.querySelector('.ced-sheet__dosave')).focus();
	}
	function save() {
		if (!readPass()) return;
		var list = unsaved();
		showMsg('GitHub에 저장하는 중…', '<div class="ced-spin" aria-hidden="true"></div>', ' ');
		post(SAVE_URL, {
			page: PAGE,
			steps: list.map(function (s) {
				return {
					css: s.css,
					requests: s.requests,
					items: s.items.filter(function (it) { return it.srcBefore; }).map(function (it) {
						return { loc: it.loc, beforeText: it.beforeText, after: it.after };
					})
				};
			})
		}).then(function (data) {
			list.forEach(function (s) { s.saved = true; });
			refreshBar();
			showMsg('저장했습니다', '<p class="ced-sheet__note">화면 주소에는 1~2분 뒤 반영됩니다.' + (data.pages === false ? ' (화면용 gh-pages 반영은 실패해 따로 올려야 합니다)' : '') + '</p>' +
				'<p class="ced-sheet__msg"><a href="' + esc(data.url) + '" target="_blank" rel="noopener">GitHub에서 바뀐 내용 보기</a></p>');
		}).catch(function (err) {
			showMsg('저장하지 못했습니다', '<p class="ced-sheet__msg is-error">' + esc(err.message || '연결할 수 없습니다.') + '</p>');
		});
	}

	/* ---------- 저장 기록 : 수정 도구로 저장한 기록을 보고, 하나씩 되돌린다 (/server/api/history.js) ---------- */
	var HISTORY_URL = ENDPOINT.replace(/claude-edit$/, 'history');
	var histList = [];
	function fmtDate(iso) {
		var d = new Date(iso), p = function (n) { return (n < 10 ? '0' : '') + n; };
		return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + p(d.getHours()) + ':' + p(d.getMinutes());
	}
	function openHistory() {
		if (st.active) deactivate(st.active);
		if (!getPass()) {
			showMsg('저장 기록', passField(), '<button type="button" class="ced-sheet__close">닫기</button><button type="button" class="ced-sheet__histgo is-primary">기록 보기</button>');
			sheet.querySelector('#cedPass').focus();
			return;
		}
		loadHistory();
	}
	function loadHistory() {
		if (!readPass()) return;
		showMsg('저장 기록', '<div class="ced-spin" aria-hidden="true"></div>', ' ');
		post(HISTORY_URL, { action: 'list', page: PAGE }).then(function (data) {
			histList = data.saves || [];
			if (!histList.length) { showMsg('저장 기록', '<p class="ced-sheet__note">아직 수정 도구로 저장한 기록이 없습니다.</p>'); return; }
			var html = '<p class="ced-sheet__note">최근 저장부터 보입니다. 되돌리면 그 저장이 바꾼 부분만 원래대로 돌아가고, 다른 저장은 그대로 남습니다.</p><ol class="ced-hist">';
			histList.forEach(function (s, i) {
				html += '<li><div><b>' + fmtDate(s.date) + '</b>' +
					(s.requests.length ? s.requests.map(function (r) { return '<span>' + esc(r) + '</span>'; }).join('') : '<em>요청 내용 기록 없음</em>') +
					'<a href="' + esc(s.url) + '" target="_blank" rel="noopener">GitHub에서 보기</a></div>' +
					(s.reverted ? '<em class="ced-hist__done">되돌림</em>' : '<button type="button" class="ced-hist__undo" data-i="' + i + '">되돌리기</button>') + '</li>';
			});
			showMsg('저장 기록', html + '</ol>');
		}).catch(function (err) {
			showMsg('기록을 불러오지 못했습니다', '<p class="ced-sheet__msg is-error">' + esc(err.message || '연결할 수 없습니다.') + '</p>');
		});
	}
	function askRevert(i) {
		var s = histList[i]; if (!s) return;
		showMsg('이 저장을 되돌릴까요?', '<p class="ced-sheet__note">' + fmtDate(s.date) + ' 저장분을 GitHub 파일에서 원래대로 돌립니다. 되돌린 것도 기록으로 남습니다.</p><ol class="ced-hist"><li><div>' +
			s.requests.map(function (r) { return '<span>' + esc(r) + '</span>'; }).join('') + '</div></li></ol>',
			'<button type="button" class="ced-sheet__histback">취소</button><button type="button" class="ced-sheet__revert is-primary" data-i="' + i + '">되돌리기</button>');
	}
	function doRevert(i) {
		var s = histList[i]; if (!s) return;
		showMsg('되돌리는 중…', '<div class="ced-spin" aria-hidden="true"></div>', ' ');
		post(HISTORY_URL, { action: 'revert', sha: s.sha }).then(function (data) {
			var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
			showMsg('되돌렸습니다', '<p class="ced-sheet__note">' + (local
				? 'GitHub 파일을 되돌렸습니다. 지금 연 화면은 내 컴퓨터 파일이라 바로 바뀌지 않습니다. GitHub 화면 주소에서는 1~2분 뒤 반영됩니다.'
				: '1~2분 뒤 새로고침하면 화면에 반영됩니다.') + (data.pages === false ? ' (화면용 gh-pages 반영은 실패해 따로 올려야 합니다)' : '') + '</p>' +
				'<p class="ced-sheet__msg"><a href="' + esc(data.url) + '" target="_blank" rel="noopener">GitHub에서 되돌린 내용 보기</a></p>',
				'<button type="button" class="ced-sheet__histback">기록으로</button><button type="button" class="ced-sheet__close is-primary">닫기</button>');
		}).catch(function (err) {
			showMsg('되돌리지 못했습니다', '<p class="ced-sheet__msg is-error">' + esc(err.message || '연결할 수 없습니다.') + '</p>',
				'<button type="button" class="ced-sheet__histback">기록으로</button><button type="button" class="ced-sheet__close is-primary">닫기</button>');
		});
	}

	sheet.addEventListener('click', function (e) {
		if (e.target.closest('.ced-sheet__close')) sheet.hidden = true;
		else if (e.target.closest('.ced-sheet__go')) send();
		else if (e.target.closest('.ced-sheet__undo')) undo();
		else if (e.target.closest('.ced-sheet__save')) openSave();
		else if (e.target.closest('.ced-sheet__dosave')) save();
		else if (e.target.closest('.ced-sheet__linkgo')) linkDo();
		else if (e.target.closest('.ced-sheet__histgo, .ced-sheet__histback')) loadHistory();
		else if (e.target.closest('.ced-hist__undo')) askRevert(+e.target.closest('.ced-hist__undo').getAttribute('data-i'));
		else if (e.target.closest('.ced-sheet__revert')) doRevert(+e.target.closest('.ced-sheet__revert').getAttribute('data-i'));
	});
	sheet.addEventListener('keydown', function (e) {
		if (e.key !== 'Enter' || e.target.id !== 'cedPass') return;
		if (sheet.querySelector('.ced-sheet__dosave')) save();
		else if (sheet.querySelector('.ced-sheet__linkgo')) linkDo();
		else if (sheet.querySelector('.ced-sheet__histgo')) loadHistory();
		else send();
	});

	/* ---------- 화면 크기·가로 넘김이 바뀌면 다시 배치 ---------- */
	var t;
	function later() { clearTimeout(t); t = setTimeout(placeAll, 60); }
	window.addEventListener('resize', later);
	window.addEventListener('load', later);
	doc.addEventListener('scroll', function (e) { if (e.target !== doc) later(); }, true);   // 코너 안 가로 스크롤
	if (window.ResizeObserver) new ResizeObserver(later).observe(doc.querySelector(SCOPE) || doc.body);

	/* ---------- 시작 ---------- */
	var closed = false;
	try { closed = localStorage.getItem(KEY) === '1'; } catch (e) {}
	setOn(!closed);
})();
