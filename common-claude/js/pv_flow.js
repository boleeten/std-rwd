/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요. (실서버는 플로우 설정을 서버가 읽어 링크를 정한다)
   페이지 연결 : 관리자(admin-claude/admin.html) > 페이지·링크 > 연결도 보기에서 저장한 common-claude/flow.json 을 읽어
   운영 중인 플로우의 "로고"와 "모바일 홈 버튼"이 가는 메인을 화면에 적용한다. 설계 : docs/page-link-editor.md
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
	function apply(o) {
		var L = window.pvLinks, f = L && L.here && L.here !== 'admin' ? current(o) : null;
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
	window.pvFlow = { get: get, use: use, onChange: function (fn) { listeners.push(fn); } };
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
