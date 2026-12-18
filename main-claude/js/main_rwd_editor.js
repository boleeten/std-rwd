/* ==========================================================================
   [미리보기 전용] Claude 수정 요청 도구 - 실서버 반영 금지
   - 고르기 : 페이지의 요소(코너, 버튼, 이미지, 글자 등)를 눌러 번호를 붙이고 바꿀 내용을 적는다
   - 지우기 : 고른 요소를 목록에서 뺀다 / 보내기 : 보낼 내용을 확인한다 (API 연결 전이라 실제로 보내지 않음)
   - 다음 단계(Claude API 연결)에서는 window.cedGetRequests() 가 돌려주는 내용을 보낸다
   ========================================================================== */
(function () {
	'use strict';

	var doc = document, root = doc.documentElement;
	var SCOPE = '#contents';
	var CORNER = '#contents .area_lv1';
	// 이 태그 안을 누르면 그 태그 전체를 고른다 (링크 안의 이미지·글자를 눌러도 링크 하나로)
	var UNIT_OUT = 'a, button, label';                                   // 1순위 : 누를 수 있는 단위
	var UNIT_IN = 'h2, h3, h4, p, img, input, select, textarea';         // 2순위
	var UI = '.ced-layer, .ced-bar, .ced-open, .ced-sheet, .pv-switch';
	var KEY = 'ced-closed';
	var st = { on: true, anns: [], active: null };

	/* ---------- 아이콘 (아이콘 가이드 : 20px, 선 1.5, 둥근 끝) ---------- */
	function ico(d) {
		return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
	}
	var ICON = {
		select: ico('<path class="ced-fill" d="M5 3.5 16.5 9.6l-5.2 1.7-2.2 5.2L5 3.5Z"/>'),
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
	var hover = el('div', 'ced-hover', '<span class="ced-hover__name"></span>'); hover.hidden = true;
	layer.appendChild(hover);

	var bar = el('div', 'ced-bar');
	bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Claude 수정 요청 도구');
	bar.innerHTML =
		'<button type="button" class="ced-tool ced-select" aria-label="요소 고르기" aria-pressed="true">' + ICON.select + '</button>' +
		'<button type="button" class="ced-tool ced-del" aria-label="고른 요소 빼기" disabled>' + ICON.del + '</button>' +
		'<button type="button" class="ced-send" disabled>보내기</button>' +
		'<button type="button" class="ced-tool ced-close" aria-label="수정 도구 닫기">' + ICON.close + '</button>';

	var openBtn = el('button', 'ced-open', ICON.select + '<span>Claude로 수정</span>');
	openBtn.type = 'button'; openBtn.hidden = true;

	var sheet = el('div', 'ced-sheet');
	sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', '보낼 내용 확인'); sheet.hidden = true;

	doc.body.appendChild(layer); doc.body.appendChild(bar);
	doc.body.appendChild(openBtn); doc.body.appendChild(sheet);

	var btnDel = bar.querySelector('.ced-del'), btnSend = bar.querySelector('.ced-send');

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
			var i = 1;
			for (var s = n; (s = s.previousElementSibling);) i++;
			var cls = n.classList.length ? '.' + n.classList[0] : '';
			parts.unshift(n.tagName.toLowerCase() + cls + ':nth-child(' + i + ')');
			n = n.parentElement;
		}
		return '[data-anchor="' + c.getAttribute('data-anchor') + '"]' + (parts.length ? ' > ' + parts.join(' > ') : '');
	}
	function px(n) { return Math.round(n) + 'px'; }

	/* ---------- 고른 요소 만들기 ---------- */
	function makeAnn(target) {
		var a = { target: target, text: '' };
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
		st.anns.push(a); renumber(); place(a); refreshBar();
		return a;
	}

	/* ---------- 배치 ---------- */
	function place(a) {
		var b = rectOf(a.target);
		var x = b.x, y = b.y, w = b.w, h = b.h;
		var noX = Math.max(4, x - 10), noY = Math.max(4, y - 10);
		a.box.style.left = px(x); a.box.style.top = px(y); a.box.style.width = px(w); a.box.style.height = px(h);
		a.no.style.left = px(noX); a.no.style.top = px(noY);
		a.memo.style.left = px(noX + 26); a.memo.style.top = px(noY);
		// 말풍선 : 높은 요소는 안쪽 위, 낮은 요소는 바로 아래
		var bw = Math.min(300, window.innerWidth - 32);
		var bx = h > 360 ? x + 16 : x;
		var by = h > 360 ? y + 16 : y + h + 8;
		bx = Math.min(Math.max(16 + window.scrollX, bx), window.scrollX + window.innerWidth - bw - 16);
		a.bubble.style.left = px(bx); a.bubble.style.top = px(by);
	}
	function placeAll() { st.anns.forEach(place); }
	function renumber() { st.anns.forEach(function (a, i) { a.no.textContent = i + 1; }); }

	/* ---------- 고르기 / 적기 / 빼기 ---------- */
	function activate(a) {
		if (st.active && st.active !== a) deactivate(st.active);
		st.active = a;
		a.box.classList.add('is-active');
		a.bubble.hidden = false; a.memo.hidden = true;
		a.inp.value = a.text; a.ok.disabled = !a.text;
		setTimeout(function () { a.inp.focus(); }, 0);
		refreshBar();
	}
	function deactivate(a) {
		a.box.classList.remove('is-active');
		a.bubble.hidden = true;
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
	}

	/* ---------- 열고 닫기 ---------- */
	function setOn(on) {
		st.on = on;
		root.classList.toggle('ced-on', on);
		layer.hidden = !on; bar.hidden = !on; openBtn.hidden = on; sheet.hidden = true;
		hover.hidden = true;
		if (!on && st.active) deactivate(st.active);
		try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch (e) {}
		if (on) placeAll();
	}
	bar.addEventListener('click', function (e) {
		var b = e.target.closest('button'); if (!b) return;
		if (b === btnDel && st.active) remove(st.active);
		else if (b === btnSend) openSheet();
		else if (b.classList.contains('ced-close')) setOn(false);
	});
	openBtn.addEventListener('click', function () { setOn(true); });

	/* ---------- 페이지 누르기 ---------- */
	doc.addEventListener('click', function (e) {
		if (!st.on || e.target.closest(UI) || !e.target.closest(SCOPE)) return;
		e.preventDefault(); e.stopPropagation();          // 편집 중에는 링크·탭·슬라이드가 움직이지 않게
		var t = pick(e.target);
		if (!t) { if (st.active) deactivate(st.active); return; }
		var had = st.anns.filter(function (a) { return a.target === t; })[0];
		activate(had || makeAnn(t));
	}, true);

	doc.addEventListener('mousemove', function (e) {
		var t = st.on && pick(e.target);
		if (!t) { hover.hidden = true; return; }
		var b = rectOf(t);
		hover.style.left = px(b.x); hover.style.top = px(b.y); hover.style.width = px(b.w); hover.style.height = px(b.h);
		hover.firstChild.textContent = elName(t);
		hover.hidden = false;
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
	function requests() {
		return st.anns.map(function (a, i) {
			var c = a.target.closest(CORNER);
			return {
				no: i + 1,
				corner: c.getAttribute('data-anchor'),
				cornerName: cornerName(c),
				element: elName(a.target),
				path: pathOf(a.target),
				html: a.target.outerHTML.replace(/\s+/g, ' ').slice(0, 2000),
				text: a.text
			};
		});
	}
	window.cedGetRequests = requests;

	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function openSheet() {
		if (st.active) deactivate(st.active);
		var list = requests();
		var html = '<h2>Claude에게 보낼 내용 ' + list.length + '개</h2>' +
			'<p class="ced-sheet__note">Claude API 연결 전이라 실제로 보내지 않습니다. 연결하면 이 내용이 그대로 전달됩니다.</p><ol>';
		list.forEach(function (r) {
			html += '<li><span class="ced-no">' + r.no + '</span><div><b>' + esc(r.element) + '</b>' +
				(r.text ? '<span>' + esc(r.text) + '</span>' : '<em>적은 내용 없음</em>') + '</div></li>';
		});
		html += '</ol><div class="ced-sheet__btns"><button type="button" class="ced-sheet__close">닫기</button></div>';
		sheet.innerHTML = html;
		sheet.hidden = false;
		sheet.querySelector('.ced-sheet__close').focus();
	}
	sheet.addEventListener('click', function (e) { if (e.target.closest('.ced-sheet__close')) sheet.hidden = true; });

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
