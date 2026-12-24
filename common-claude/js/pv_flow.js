/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요. (실서버는 플로우 설정을 서버가 읽어 링크를 정한다)
   페이지 연결 : 관리자(admin-claude/admin.html) > 페이지·링크 > 연결도 보기에서 저장한 common-claude/flow.json 을 읽어
   운영 중인 플로우의 "로고"와 "모바일 홈 버튼"이 가는 메인, 자유 링크로 고른 메인의 배너·버튼이 가는 곳을 화면에 적용한다. 설계 : docs/page-link-editor.md
   - 어느 플로우인지 : 메인을 열면 그 메인에서 시작하는 운영 중 플로우. 둘 이상이면 방문자 비율로 하나를 골라 이 브라우저에 기억한다.
     장바구니처럼 메인이 아닌 페이지는 마지막에 고른 플로우를 따른다 (종합몰 메인에서 온 장바구니의 로고는 종합몰 메인으로 간다)
   - 파일을 못 읽거나 맞는 플로우가 없으면 pv_links.js 의 기본 연결 그대로 둔다
   pv_links.js 다음에 부른다. 카테고리 메뉴의 자동 연결은 pv_gnb.js 가 한다
   ========================================================================== */
(function () {
	var KEY = 'std-flow', PICK = 'std-flow-id', listeners = [];
	var me = document.currentScript || document.querySelector('script[src*="pv_flow.js"]');
	function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
	function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
	function ok(o) {
		return !!o && typeof o.v === 'number' && ['nodes', 'flows', 'stores', 'free'].every(function (k) { return Array.isArray(o[k]); }) && !!o.layouts && o.flows.length > 0 &&
			o.flows.every(function (f) { return !!f && typeof f.id === 'string' && !!f.links && !!f.lay; });
	}
	function get() { // 이 브라우저가 마지막으로 본 연결. 없으면 null
		var o = null;
		try { o = JSON.parse(read(KEY)); } catch (e) {}
		return ok(o) ? o : null;
	}
	function current(o) { // 지금 페이지에 적용할 플로우. 없으면 null
		var here = window.pvLinks ? pvLinks.here : '', last = read(PICK);
		var live = o.flows.filter(function (f) { return f.status === 'live'; });
		var isMain = o.nodes.some(function (n) { return n.id === here && n.type === 'main'; });
		if (isMain) live = live.filter(function (f) { return f.entry === here; });
		if (!live.length) return null;
		var hit = live.filter(function (f) { return f.id === last; })[0];
		if (hit) return hit;
		if (!isMain) return live[0];
		var sum = live.reduce(function (a, f) { return a + (f.ratio || 0); }, 0), r = Math.random() * sum;
		for (var i = 0; i < live.length - 1; i++) { r -= live[i].ratio || 0; if (r < 0) break; }
		return live[i];
	}
	/* 배너 목록 : 메인의 코너(module_N) 안에 있는 배너, 바로가기, 더보기 링크. 상품 카드는 규칙대로 상품상세로 가므로 뺀다
	   관리자(파일을 읽어서)와 메인(지금 화면)이 같은 함수를 쓴다. sel 은 코너 아래 몇 번째 자식인지 따라간 경로 (AI 수정 도구와 같은 모양) */
	function spots(doc) {
		var out = [];
		[].forEach.call(doc.querySelectorAll('[data-anchor^="module_"]'), function (m) {
			var c = m.previousSibling, h = m.querySelector('h3');
			while (c && c.nodeType === 3) c = c.previousSibling;
			var corner = (c && c.nodeType === 8 ? c.nodeValue : h ? h.textContent : '').replace(/\(.*?\)|\[.*?\]/g, '').trim();
			[].forEach.call(m.querySelectorAll('a'), function (a) {
				if (a.closest('.gdImg, .gdInfo')) return;
				var path = [], words = [], n, w, img = a.querySelector('img');
				for (n = a; n !== m; n = n.parentElement) path.unshift(n.localName + ':nth-child(' + ([].indexOf.call(n.parentElement.children, n) + 1) + ')');
				w = doc.createTreeWalker(a, 4);
				while (w.nextNode()) words.push(w.currentNode.nodeValue);
				out.push({ el: a, corner: corner, img: img ? img.getAttribute('src') : '', sel: '[data-anchor="' + m.getAttribute('data-anchor') + '"] > ' + path.join(' > '),
					text: words.join(' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim() || (img && img.alt) || '글자 없는 링크' });
			});
		});
		return out;
	}
	// 저장한 자리 찾기 : 같은 자리에 같은 글자 → 같은 코너에 같은 글자가 하나뿐이면 그것(배너 순서가 바뀐 경우) → 같은 자리(글자만 바뀐 경우)
	function spotOf(list, l) {
		var at = list.filter(function (s) { return s.sel === l.sel; })[0], mod = String(l.sel).split(' > ')[0];
		if (at && at.text === l.spot) return at;
		var same = list.filter(function (s) { return s.text === l.spot && s.sel.split(' > ')[0] === mod; });
		return same.length === 1 ? same[0] : at || null;
	}
	function target(l) { // 자유 링크가 가는 주소. 만들기 전 페이지면 ''
		var L = window.pvLinks, k = l.to;
		if (l.url) return /^https?:\/\//i.test(l.url) ? l.url : '';
		if (k === 'mypage' && l.param) k = Object.keys(L.pages).filter(function (x) { return L.pages[x].sub && L.pages[x].name === l.param; })[0];
		return k && L.pages[k] && L.pages[k].path ? L.url(L.pages[k].path) : '';
	}
	var SPOTS = spots(document), linked = []; // 미리보기 js 가 배너 복사본을 붙이기 전에 자리를 기억한다
	function twins(a) { // 끝없이 도는 배너의 복사본에서 같은 자리에 있는 링크까지
		var b = a.closest('[data-loop]'), steps = [], n;
		if (!b) return [a];
		for (n = a; n !== b; n = n.parentElement) steps.unshift([].indexOf.call(n.parentElement.children, n));
		return [].filter.call(b.parentElement.children, function (k) { return k.getAttribute('data-loop') === b.getAttribute('data-loop'); })
			.map(function (k) { return steps.reduce(function (p, i) { return p && p.children[i]; }, k); }).filter(Boolean);
	}
	function applyFree(o) {
		linked.forEach(function (x) { x[0].setAttribute('href', x[1]); }); // 지운 링크는 원래대로
		linked = [];
		o.free.forEach(function (l) {
			var s = l.sel && l.from === pvLinks.here && spotOf(SPOTS, l), href = s && target(l);
			if (href) twins(s.el).forEach(function (a) { linked.push([a, a.getAttribute('href') || '#']); a.setAttribute('href', href); });
		});
	}
	function apply(o) {
		var L = window.pvLinks, f = L && L.here && L.here !== 'admin' ? current(o) : null;
		if (L && L.here && L.here !== 'admin') { applyFree(o); L.applySaved(); }
		if (!f) return;
		if (o.nodes.some(function (n) { return n.id === L.here && n.type === 'main'; })) write(PICK, f.id);
		L.links.forEach(function (l) {
			var p = l.slot && L.pages[f.links[l.slot]];
			if (!p || !p.path) return; // 만들기 전 페이지면 기본 연결 그대로
			[].forEach.call(document.querySelectorAll(l.sel), function (a) { a.setAttribute('href', L.url(p.path)); });
		});
		L.applySaved(); // AI 수정 도구로 저장한 링크가 항상 먼저
	}
	function use(o) {
		if (!ok(o)) return;
		write(KEY, JSON.stringify(o));
		apply(o);
		listeners.forEach(function (fn) { fn(o); });
	}
	window.pvFlow = { get: get, use: use, spots: spots, spotOf: spotOf, target: target, onChange: function (fn) { listeners.push(fn); } };
	if (get()) apply(get());
	window.addEventListener('storage', function (e) { // 다른 탭(관리자)에서 저장하면 바로 따라 바뀐다
		var o = e.key === KEY ? get() : null;
		if (o) { apply(o); listeners.forEach(function (fn) { fn(o); }); }
	});
	if (!me || !window.fetch) return;
	fetch(new URL('../flow.json', me.src).href, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (o) {
		var old = get();
		if (ok(o) && (!old || o.v > old.v)) use(o);
	}).catch(function () {}); // 못 읽으면 지금 화면 그대로
})();
