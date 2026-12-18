/* ==========================================================================
   [미리보기 전용] 코너 수정 요청 도구 (Claude 편집 UI) - 실서버 반영 금지
   - 고르기 : 코너를 눌러 번호를 붙이고, 바꿀 내용을 적는다
   - 펜 / 사각형 / 글자 : 화면 위에 표시를 남긴다
   - 지우기 : 고른 표시를 지운다 / 보내기 : 보낼 내용을 확인한다 (API 연결 전이라 실제로 보내지 않음)
   - 다음 단계(Claude API 연결)에서는 window.cedGetRequests() 가 돌려주는 내용을 보낸다
   ========================================================================== */
(function () {
	'use strict';

	var doc = document, root = doc.documentElement;
	var CORNER = '#contents .area_lv1';
	var UI = '.ced-layer, .ced-bar, .ced-open, .ced-sheet, .ced-surface, .pv-switch';
	var KEY = 'ced-closed';
	var st = { on: true, tool: 'select', anns: [], active: null, uid: 0 };

	/* ---------- 아이콘 (아이콘 가이드 : 20px, 선 1.5, 둥근 끝) ---------- */
	function ico(d, extra) {
		return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + (extra || '') + '</svg>';
	}
	var ICON = {
		select: ico('<path class="ced-fill" d="M5 3.5 16.5 9.6l-5.2 1.7-2.2 5.2L5 3.5Z"/>'),
		pen: ico('<path d="m13.3 3.7 3 3L7.4 15.6l-3.9.9.9-3.9 8.9-8.9Z"/><path d="m11.5 5.5 3 3"/>'),
		rect: ico('<rect x="3.75" y="3.75" width="12.5" height="12.5" rx="1.5"/>'),
		text: ico('<path d="M4.5 4.5h11M10 4.5v11"/>'),
		del: ico('<path d="M3.5 5.5h13M8 5.5V4h4v1.5M5.5 5.5l.8 10.5h7.4l.8-10.5M8.5 8.5v5M11.5 8.5v5"/>'),
		close: ico('<path d="m5 5 10 10M15 5 5 15"/>')
	};

	/* ---------- 화면 만들기 ---------- */
	function el(tag, cls, html) {
		var n = doc.createElement(tag);
		if (cls) n.className = cls;
		if (html != null) n.innerHTML = html;
		return n;
	}
	var layer = el('div', 'ced-layer');
	var svgNS = 'http://www.w3.org/2000/svg';
	var svg = doc.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'ced-svg');
	svg.setAttribute('width', '1'); svg.setAttribute('height', '1');   // 크기를 페이지에 맞추면 화면이 좁아질 때 가로 넘침이 남는다. 그림은 overflow:visible 로 보인다
	var hover = el('div', 'ced-hover', '<span class="ced-hover__name"></span>'); hover.hidden = true;
	layer.appendChild(svg); layer.appendChild(hover);

	var surface = el('div', 'ced-surface'); surface.hidden = true;
	var draft = el('div', 'ced-draft');

	var bar = el('div', 'ced-bar');
	bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Claude 수정 요청 도구');
	bar.innerHTML =
		'<button type="button" class="ced-tool" data-tool="select" aria-label="코너 고르기" aria-pressed="true">' + ICON.select + '</button>' +
		'<button type="button" class="ced-tool" data-tool="pen" aria-label="펜으로 표시" aria-pressed="false">' + ICON.pen + '</button>' +
		'<button type="button" class="ced-tool" data-tool="rect" aria-label="사각형으로 영역 표시" aria-pressed="false">' + ICON.rect + '</button>' +
		'<button type="button" class="ced-tool" data-tool="text" aria-label="글자 메모 넣기" aria-pressed="false">' + ICON.text + '</button>' +
		'<button type="button" class="ced-tool ced-del" aria-label="고른 표시 지우기" disabled>' + ICON.del + '</button>' +
		'<button type="button" class="ced-send" disabled>보내기</button>' +
		'<button type="button" class="ced-tool ced-close" aria-label="수정 도구 닫기">' + ICON.close + '</button>';

	var openBtn = el('button', 'ced-open', ICON.pen + '<span>Claude로 수정</span>');
	openBtn.type = 'button'; openBtn.hidden = true;

	var sheet = el('div', 'ced-sheet');
	sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', '보낼 내용 확인'); sheet.hidden = true;

	doc.body.appendChild(layer); doc.body.appendChild(surface); doc.body.appendChild(bar);
	doc.body.appendChild(openBtn); doc.body.appendChild(sheet);

	var btnDel = bar.querySelector('.ced-del'), btnSend = bar.querySelector('.ced-send');

	/* ---------- 위치 계산 ---------- */
	function rectOf(node) {
		if (!node) return { x: 0, y: 0, w: root.scrollWidth, h: root.scrollHeight };
		var r = node.getBoundingClientRect();
		return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
	}
	// 페이지 위치(px)에서 가장 가까운 코너 : 코너 사이 빈 곳이면 위아래로 가까운 코너
	function cornerNear(x, y) {
		var best = null, gap = Infinity;
		doc.querySelectorAll(CORNER).forEach(function (c) {
			var b = rectOf(c);
			var d = y < b.y ? b.y - y : (y > b.y + b.h ? y - (b.y + b.h) : 0);
			if (d < gap) { gap = d; best = c; }
		});
		return best;
	}
	function cornerName(c) {
		if (!c) return '페이지';
		var h = c.querySelector('.mnBx-title__head h3');
		if (h && h.textContent.trim()) return h.textContent.replace(/\s+/g, ' ').trim();
		if (c.querySelector('.visual-banner.tp-peek')) return '메인 배너';
		if (c.querySelector('.visual-quick')) return '카테고리 바로가기';
		if (c.querySelector('.visual-band')) return '띠배너';
		return c.getAttribute('data-anchor') || '코너';
	}
	function px(n) { return Math.round(n) + 'px'; }

	/* ---------- 표시 만들기 ---------- */
	function makeBoxAnn(type, corner, rel) {
		var a = { id: ++st.uid, type: type, corner: corner, rel: rel, text: '' };
		a.box = el('div', 'ced-box');
		a.no = el('span', 'ced-no');
		a.memo = el('span', 'ced-memo'); a.memo.hidden = true;
		a.bubble = el('div', 'ced-bubble',
			'<input type="text" class="ced-bubble__inp" placeholder="Claude에게 변경할 내용을 알려주세요" aria-label="변경할 내용">' +
			'<button type="button" class="ced-bubble__ok" aria-label="적기" disabled></button>');
		a.bubble.hidden = true;
		a.inp = a.bubble.querySelector('input'); a.ok = a.bubble.querySelector('button');
		[a.box, a.no, a.memo].forEach(function (n) { n.addEventListener('click', function (e) { e.stopPropagation(); activate(a); }); });
		a.inp.addEventListener('input', function () { a.ok.disabled = !a.inp.value.trim(); });
		a.inp.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && !e.isComposing && a.inp.value.trim()) { e.preventDefault(); confirm(a); }
		});
		a.ok.addEventListener('click', function () { confirm(a); });
		layer.appendChild(a.box); layer.appendChild(a.no); layer.appendChild(a.memo); layer.appendChild(a.bubble);
		return add(a);
	}
	function makeTextAnn(corner, rel) {
		var a = { id: ++st.uid, type: 'text', corner: corner, rel: rel, text: '' };
		a.box = el('div', 'ced-text');
		a.box.contentEditable = 'true';
		a.box.setAttribute('data-placeholder', 'Claude에게 남길 메모');
		a.box.setAttribute('role', 'textbox'); a.box.setAttribute('aria-label', '글자 메모');
		a.no = el('span', 'ced-no');
		a.box.addEventListener('focus', function () { activate(a, true); });
		a.box.addEventListener('input', function () { a.text = a.box.textContent.trim(); refreshBar(); });
		a.box.addEventListener('blur', function () { if (!a.box.textContent.trim()) remove(a); });
		a.box.addEventListener('keydown', function (e) { if (e.key === 'Escape') a.box.blur(); });
		a.no.addEventListener('click', function (e) { e.stopPropagation(); a.box.focus(); });
		layer.appendChild(a.box); layer.appendChild(a.no);
		return add(a);
	}
	function makePenAnn(corner, pts) {
		var a = { id: ++st.uid, type: 'pen', corner: corner, pts: pts, text: '' };
		a.path = doc.createElementNS(svgNS, 'path');
		a.path.addEventListener('click', function (e) { e.stopPropagation(); activate(a); });
		svg.appendChild(a.path);
		return add(a);
	}
	function add(a) {
		st.anns.push(a); renumber(); place(a); refreshBar();
		return a;
	}

	/* ---------- 배치 ---------- */
	function place(a) {
		var b = rectOf(a.corner);
		if (a.type === 'pen') {
			a.path.setAttribute('d', a.pts.map(function (p, i) { return (i ? 'L' : 'M') + (b.x + p[0]).toFixed(1) + ' ' + (b.y + p[1]).toFixed(1); }).join(''));
			return;
		}
		var x, y, w, h;
		if (a.type === 'select') { x = b.x; y = b.y; w = b.w; h = b.h; }
		else { x = b.x + a.rel.x; y = b.y + a.rel.y; w = a.rel.w || 0; h = a.rel.h || 0; }
		var noX = Math.max(4, x - 10), noY = Math.max(4, y - 10);
		if (a.type === 'text') {
			a.box.style.left = px(x); a.box.style.top = px(y);
			a.no.style.left = px(Math.max(4, x - 10)); a.no.style.top = px(Math.max(4, y - 10));
			return;
		}
		a.box.style.left = px(x); a.box.style.top = px(y); a.box.style.width = px(w); a.box.style.height = px(h);
		a.no.style.left = px(noX); a.no.style.top = px(noY);
		a.memo.style.left = px(noX + 26); a.memo.style.top = px(noY);
		// 말풍선 : 높은 코너는 안쪽 위, 낮은 영역은 아래
		var bw = Math.min(300, window.innerWidth - 32);
		var bx = h > 360 ? x + 16 : x;
		var by = h > 360 ? y + 16 : y + h + 8;
		bx = Math.min(Math.max(16 + window.scrollX, bx), window.scrollX + window.innerWidth - bw - 16);
		a.bubble.style.left = px(bx); a.bubble.style.top = px(by);
	}
	function placeAll() {
		st.anns.forEach(place);
	}
	function renumber() {
		var n = 0;
		st.anns.forEach(function (a) { if (a.no) a.no.textContent = ++n; });
	}

	/* ---------- 고르기 / 적기 / 지우기 ---------- */
	function activate(a, fromFocus) {
		if (st.active && st.active !== a) deactivate(st.active);
		st.active = a;
		if (a.type === 'pen') a.path.classList.add('is-active');
		else a.box.classList.add('is-active');
		if (a.bubble) {
			a.bubble.hidden = false; a.memo.hidden = true;
			a.inp.value = a.text; a.ok.disabled = !a.text;
			setTimeout(function () { a.inp.focus(); }, 0);
		}
		if (a.type === 'text' && !fromFocus) a.box.focus();
		refreshBar();
	}
	function deactivate(a) {
		if (a.type === 'pen') a.path.classList.remove('is-active');
		else a.box.classList.remove('is-active');
		if (a.bubble) {
			a.bubble.hidden = true;
			a.memo.textContent = a.text; a.memo.hidden = !a.text;
		}
		if (st.active === a) st.active = null;
		refreshBar();
	}
	function confirm(a) {
		a.text = a.inp.value.trim();
		deactivate(a);
	}
	function remove(a) {
		['box', 'no', 'memo', 'bubble', 'path'].forEach(function (k) { if (a[k] && a[k].parentNode) a[k].parentNode.removeChild(a[k]); });
		st.anns = st.anns.filter(function (x) { return x !== a; });
		if (st.active === a) st.active = null;
		renumber(); refreshBar();
	}
	function refreshBar() {
		btnDel.disabled = !st.active;
		btnSend.disabled = !st.anns.length;
	}

	/* ---------- 도구 바꾸기 / 열고 닫기 ---------- */
	function setTool(t) {
		st.tool = t;
		bar.querySelectorAll('[data-tool]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tool') === t)); });
		root.setAttribute('data-ced-tool', t);
		surface.hidden = !(st.on && (t === 'pen' || t === 'rect'));
		hover.hidden = true;
		if (st.active) deactivate(st.active);
	}
	function setOn(on) {
		st.on = on;
		root.classList.toggle('ced-on', on);
		layer.hidden = !on; bar.hidden = !on; openBtn.hidden = on; sheet.hidden = true;
		surface.hidden = !(on && (st.tool === 'pen' || st.tool === 'rect'));
		hover.hidden = true;
		if (!on && st.active) deactivate(st.active);
		try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch (e) {}
		if (on) placeAll();
	}

	bar.addEventListener('click', function (e) {
		var b = e.target.closest('button'); if (!b) return;
		if (b.hasAttribute('data-tool')) setTool(b.getAttribute('data-tool'));
		else if (b === btnDel && st.active) remove(st.active);
		else if (b === btnSend) openSheet();
		else if (b.classList.contains('ced-close')) setOn(false);
	});
	openBtn.addEventListener('click', function () { setOn(true); });

	/* ---------- 페이지 누르기 (고르기, 글자) ---------- */
	doc.addEventListener('click', function (e) {
		if (!st.on || e.target.closest(UI)) return;
		if (!e.target.closest('#contents')) return;
		e.preventDefault(); e.stopPropagation();          // 편집 중에는 링크·탭·슬라이드가 움직이지 않게
		var c = e.target.closest(CORNER);
		if (st.tool === 'select') {
			if (!c) { if (st.active) deactivate(st.active); return; }
			var had = st.anns.filter(function (a) { return a.type === 'select' && a.corner === c; })[0];
			activate(had || makeBoxAnn('select', c, null));
		} else if (st.tool === 'text') {
			if (st.active) deactivate(st.active);
			c = c || cornerNear(e.pageX, e.pageY);
			var b = rectOf(c);
			activate(makeTextAnn(c, { x: e.pageX - b.x, y: e.pageY - b.y }));
		}
	}, true);

	doc.addEventListener('mousemove', function (e) {
		if (!st.on || st.tool !== 'select' || e.target.closest(UI)) { hover.hidden = true; return; }
		var c = e.target.closest && e.target.closest(CORNER);
		if (!c) { hover.hidden = true; return; }
		var b = rectOf(c);
		hover.style.left = px(b.x); hover.style.top = px(b.y); hover.style.width = px(b.w); hover.style.height = px(b.h);
		hover.firstChild.textContent = cornerName(c);
		hover.hidden = false;
	});

	/* ---------- 펜 / 사각형 그리기 ---------- */
	var drag = null;
	surface.addEventListener('pointerdown', function (e) {
		if (st.active) deactivate(st.active);
		surface.setPointerCapture(e.pointerId);
		drag = { x: e.pageX, y: e.pageY, pts: [[e.pageX, e.pageY]] };
		if (st.tool === 'pen') {
			drag.path = doc.createElementNS(svgNS, 'path'); svg.appendChild(drag.path);
		} else {
			layer.appendChild(draft);
		}
	});
	surface.addEventListener('pointermove', function (e) {
		if (!drag) return;
		if (st.tool === 'pen') {
			drag.pts.push([e.pageX, e.pageY]);
			drag.path.setAttribute('d', drag.pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(''));
		} else {
			var x = Math.min(drag.x, e.pageX), y = Math.min(drag.y, e.pageY);
			draft.style.left = px(x); draft.style.top = px(y);
			draft.style.width = px(Math.abs(e.pageX - drag.x)); draft.style.height = px(Math.abs(e.pageY - drag.y));
		}
	});
	surface.addEventListener('pointerup', function (e) {
		if (!drag) return;
		var d = drag; drag = null;
		d.corner = st.tool === 'pen' ? cornerNear(d.x, d.y) : cornerNear((d.x + e.pageX) / 2, (d.y + e.pageY) / 2);
		var b = rectOf(d.corner);
		if (st.tool === 'pen') {
			svg.removeChild(d.path);
			if (d.pts.length > 2) makePenAnn(d.corner, d.pts.map(function (p) { return [p[0] - b.x, p[1] - b.y]; }));
		} else {
			if (draft.parentNode) draft.parentNode.removeChild(draft);
			var w = Math.abs(e.pageX - d.x), h = Math.abs(e.pageY - d.y);
			if (w < 8 || h < 8) return;
			var a = makeBoxAnn('rect', d.corner, { x: Math.min(d.x, e.pageX) - b.x, y: Math.min(d.y, e.pageY) - b.y, w: w, h: h });
			setTool('select');                       // 그린 뒤에는 바로 적을 수 있게
			activate(a);
		}
	});

	/* ---------- 키보드 ---------- */
	doc.addEventListener('keydown', function (e) {
		if (!st.on) return;
		var typing = e.target.closest && e.target.closest('input, textarea, [contenteditable="true"]');
		if (e.key === 'Escape') {
			if (!sheet.hidden) sheet.hidden = true;
			else if (st.active) deactivate(st.active);
		} else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && st.active) {
			e.preventDefault(); remove(st.active);
		}
	});

	/* ---------- 보내기 : 보낼 내용 ---------- */
	var TYPE = { select: '코너', rect: '영역', text: '메모', pen: '펜 표시' };
	function requests() {
		var n = 0;
		return st.anns.map(function (a) {
			return {
				no: a.type === 'pen' ? null : ++n,
				type: a.type,
				corner: a.corner ? a.corner.getAttribute('data-anchor') : null,
				cornerName: cornerName(a.corner),
				area: a.type === 'rect' ? { x: Math.round(a.rel.x), y: Math.round(a.rel.y), w: Math.round(a.rel.w), h: Math.round(a.rel.h) } : null,
				text: a.text
			};
		});
	}
	window.cedGetRequests = requests;

	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function openSheet() {
		if (st.active) deactivate(st.active);
		var list = requests();
		var pens = list.filter(function (r) { return r.type === 'pen'; });
		var html = '<h2>Claude에게 보낼 내용 ' + list.filter(function (r) { return r.no; }).length + '개</h2>' +
			'<p class="ced-sheet__note">Claude API 연결 전이라 실제로 보내지 않습니다. 연결하면 이 내용이 그대로 전달됩니다.</p><ol>';
		list.forEach(function (r) {
			if (!r.no) return;
			html += '<li><span class="ced-no">' + r.no + '</span><div><b>' + esc(r.cornerName) + ' · ' + TYPE[r.type] + '</b>' +
				(r.text ? '<span>' + esc(r.text) + '</span>' : '<em>적은 내용 없음</em>') + '</div></li>';
		});
		if (pens.length) {
			html += '<li><span class="ced-no">✎</span><div><b>펜 표시 ' + pens.length + '개</b><span>' +
				esc(pens.map(function (r) { return r.cornerName; }).filter(function (v, i, s) { return s.indexOf(v) === i; }).join(', ')) + '</span></div></li>';
		}
		html += '</ol><div class="ced-sheet__btns"><button type="button" class="ced-sheet__close">닫기</button></div>';
		sheet.innerHTML = html;
		sheet.hidden = false;
		sheet.querySelector('.ced-sheet__close').focus();
	}
	sheet.addEventListener('click', function (e) { if (e.target.closest('.ced-sheet__close')) sheet.hidden = true; });

	/* ---------- 화면 크기가 바뀌면 다시 배치 ---------- */
	var t;
	function later() { clearTimeout(t); t = setTimeout(placeAll, 100); }
	window.addEventListener('resize', later);
	window.addEventListener('load', later);
	if (window.ResizeObserver) new ResizeObserver(later).observe(doc.querySelector('#contents') || doc.body);

	/* ---------- 시작 ---------- */
	setTool('select');
	var closed = false;
	try { closed = localStorage.getItem(KEY) === '1'; } catch (e) {}
	setOn(!closed);
})();
