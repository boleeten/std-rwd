/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요. (실서버는 공통 헤더가 카테고리 데이터를 넣는다)
   상단 메뉴 : 관리자(admin-claude/admin.html) > GNB 메뉴 관리에서 저장한 common-claude/gnb.json 을 읽어
   패션 메인, 종합몰 메인, 장바구니의 PC 메뉴를 다시 그린다. 저장한 적이 없으면 HTML 에 적힌 예시 메뉴 그대로 둔다.
   - 패션 메인 : 메뉴 이름 + 중카테고리 목록(hd-sub) + 전체 카테고리(hd-mega). 마크업은 main_rwd.html 의 예시와 같다
   - 종합몰 메인(.hd2) : 전체 카테고리(hd-mega)만. 상단 메뉴는 오늘끝딜, 쇼핑라이브 같은 서비스 메뉴라 바꾸지 않는다
   - 장바구니 : 메뉴 이름만 (레이어가 없다)
   pv_links.js 다음, 페이지 JS 보다 먼저 부른다.
   { v, cate: [{ name, page, show, sub: [{ name, page, items: [{ name, page }] }] }], shop: [{ name, page, show }] }
   page : 이동할 페이지 (pv_links.js 의 pages 이름). 비어 있으면 카테고리는 단계에 맞는 페이지로 자동 연결(pv_links.js 의 CATE), 쇼핑 메뉴는 이동하지 않는다
   ========================================================================== */
(function () {
	var KEY = 'std-gnb', listeners = [];
	var me = document.currentScript || document.querySelector('script[src*="pv_gnb.js"]');
	function menu(m) { return !!m && typeof m.name === 'string'; }
	function ok(o) {
		return !!o && typeof o.v === 'number' && Array.isArray(o.cate) && Array.isArray(o.shop) && o.shop.every(menu) &&
			o.cate.every(function (m) { return menu(m) && Array.isArray(m.sub) && m.sub.every(function (s) { return menu(s) && Array.isArray(s.items) && s.items.every(menu); }); });
	}
	function get() { // 이 브라우저가 마지막으로 본 메뉴. 없으면 null
		var o = null;
		try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
		return ok(o) ? o : null;
	}

	/* 화면 그리기 : 이름은 항상 글자로만 넣는다 */
	function el(tag, cls, kids) {
		var n = document.createElement(tag);
		if (cls) n.className = cls;
		(kids || []).forEach(function (k) { n.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
		return n;
	}
	function a(name, page, d) { // d : 카테고리 단계(0 대, 1 중, 2 소). 쇼핑 메뉴는 없음
		var L = window.pvLinks;
		if (!page && d >= 0 && L && L.cate) page = L.cate[d];
		var p = L && Object.prototype.hasOwnProperty.call(L.pages, page || '') ? L.pages[page] : null, n = el('a', '', [name]);
		n.href = p && p.path ? L.url(p.path) : '#';
		return n;
	}
	function li(kids, cls) { return el('li', cls, kids); }
	function fill(box, kids) { box.textContent = ''; kids.forEach(function (k) { box.appendChild(k); }); }
	function shown(m) { return m.show !== false; }
	function fit() { // 한 줄에 다 안 들어가면 뒤쪽 대카테고리부터 감춘다 (전체 카테고리에는 모두 나온다)
		var $head = document.querySelector('.head-gnb'), $shop = document.querySelector('.head-gnb .gnb-shop'), lis = document.querySelectorAll('.head-gnb .gnb > li');
		$head.style.whiteSpace = 'nowrap';
		[].forEach.call(lis, function (n) { n.style.display = ''; });
		for (var i = lis.length - 1; i > 0 && $shop.getBoundingClientRect().right > $head.getBoundingClientRect().right + 1; i--) lis[i].style.display = 'none';
	}
	var fitOn = false;
	function render(o) {
		var $gnb = document.querySelector('.head-gnb .gnb'), $shop = document.querySelector('.head-gnb .gnb-shop'), $mega = document.querySelector('.hd-mega');
		if (!$gnb || !$shop) return;
		var cate = o.cate.filter(shown);
		if (!document.querySelector('.hd2')) bar($gnb, $shop, $mega, cate, o.shop.filter(shown));
		if ($mega) mega($mega, cate);
	}
	function bar($gnb, $shop, $mega, cate, shop) { // 상단 메뉴 한 줄
		fill($shop, shop.map(function (m) { return li([a(m.name, m.page)]); }));
		fill($gnb, cate.map(function (m, i) {
			if (!$mega || !m.sub.length) return li([a(m.name, m.page, 0)]); // 중카테고리가 없으면 레이어 없이 바로 이동
			var id = 'hd-sub-' + (i + 1), b = el('button', 'js-sub', [m.name]), box = el('div', 'hd-sub', [el('ul', '', m.sub.map(function (s) { return li([a(s.name, s.page, 1)]); }))]);
			b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id);
			box.id = id;
			return li([b, box], 'has-sub');
		}));
		fit();
		if (!fitOn) { fitOn = true; window.addEventListener('resize', fit); window.addEventListener('load', fit); }
	}
	function mega($mega, cate) {
		// 전체 카테고리 : 왼쪽 대카테고리에 마우스를 올리면(또는 Tab 으로 옮기면) 오른쪽이 그 카테고리로 바뀐다
		var $lst = $mega.querySelector('.hd-mega__lst'), $cols = $mega.querySelector('.hd-mega__cols');
		var links = cate.map(function (m) { return a(m.name, m.page, 0); });
		function pick(i) {
			links.forEach(function (n, k) { n.classList.toggle('is-on', k === i); });
			fill($cols, (cate[i] ? cate[i].sub : []).map(function (s) {
				return el('div', 'hd-mega__col', [el('strong', '', [a(s.name, s.page, 1)]), el('ul', '', s.items.map(function (t) { return li([a(t.name, t.page, 2)]); }))]);
			}));
		}
		links.forEach(function (n, i) { n.addEventListener('mouseenter', function () { pick(i); }); n.addEventListener('focus', function () { pick(i); }); });
		fill($lst, links.map(function (n) { return li([n]); }));
		pick(0);
	}

	function use(o) {
		if (!ok(o)) return;
		try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
		render(o);
		listeners.forEach(function (fn) { fn(o); });
	}
	window.pvGnb = { get: get, use: use, onChange: function (fn) { listeners.push(fn); } };
	if (get()) render(get());
	window.addEventListener('storage', function (e) { // 다른 탭(관리자)에서 저장하면 바로 따라 바뀐다
		var o = e.key === KEY ? get() : null;
		if (o) { render(o); listeners.forEach(function (fn) { fn(o); }); }
	});
	if (!me || !window.fetch) return;
	fetch(new URL('../gnb.json', me.src).href, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (o) {
		var old = get();
		if (ok(o) && (!old || o.v > old.v)) use(o);
	}).catch(function () {}); // 못 읽으면 지금 화면 그대로
})();
