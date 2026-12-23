/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요.
   브랜드 컬러 선택 저장 : 고른 색(p-color_0~11)을 이 브라우저에 기억해 두고,
   이 파일을 부르는 모든 페이지(메인, 장바구니)의 .wrap[data-point] 를 바꾼다.
   공통 설정(std-round 모서리, std-rectangle 썸네일 비율, std-dim 썸네일 박스)도 같은 방식으로 기억한다.
   고르는 곳은 관리자(admin-claude/admin.html) > 사이트 설정. 열려 있는 다른 탭도 바로 따라 바뀐다.
   실서버에서는 관리자 설정이 data-point 값과 .wrap 클래스를 넣는다.
   ========================================================================== */
(function () {
	var KEY = 'std-point';
	var LIST = [
		{ id: 'p-color_0', name: 'blue', color: '#486af4' },
		{ id: 'p-color_1', name: 'red', color: '#ef4646' },
		{ id: 'p-color_2', name: 'orange', color: '#ff4e00' },
		{ id: 'p-color_3', name: 'yellow', color: '#ffa800' },
		{ id: 'p-color_4', name: 'brown', color: '#a9804d' },
		{ id: 'p-color_5', name: 'gbrown', color: '#83705b' },
		{ id: 'p-color_6', name: 'green', color: '#1fa06e' },
		{ id: 'p-color_7', name: 'teal', color: '#22ced4' },
		{ id: 'p-color_8', name: 'sblue', color: '#3c95f3' },
		{ id: 'p-color_9', name: 'purple', color: '#8e2aff' },
		{ id: 'p-color_10', name: 'magenta', color: '#fe2b74' },
		{ id: 'p-color_11', name: 'black', color: '#181818' }
	];
	var listeners = [];
	function valid(id) { return LIST.some(function (c) { return c.id === id; }); }
	function get() {
		var v = null;
		try { v = localStorage.getItem(KEY); } catch (e) {}
		return valid(v) ? v : null;
	}
	function apply(id) {
		if (!valid(id)) return;
		[].forEach.call(document.querySelectorAll('.wrap[data-point]'), function (w) { w.setAttribute('data-point', id); });
		listeners.forEach(function (fn) { fn(id); });
	}
	function set(id) {
		if (!valid(id)) return;
		try { localStorage.setItem(KEY, id); } catch (e) {}
		apply(id);
	}
	function current() {
		var w = document.querySelector('.wrap[data-point]');
		return w ? w.getAttribute('data-point') : LIST[0].id;
	}
	window.pvPoint = { list: LIST, get: current, set: set, onChange: function (fn) { listeners.push(fn); } };
	// 저장된 색이 있으면 바로 적용 (없으면 HTML 의 data-point 그대로)
	if (get()) apply(get());
	// 다른 탭에서 바꾸면 이 탭도 따라 바뀐다
	window.addEventListener('storage', function (e) { if (e.key === KEY && valid(e.newValue)) apply(e.newValue); });
})();

// 공통 설정 (std-round / std-rectangle / std-dim) : 관리자에서 바꾼 값을 기억해 모든 페이지에 적용
(function () {
	var KEY = 'std-setting';
	var CLS = ['std-round', 'std-rectangle', 'std-dim'];
	var listeners = [];
	function load() {
		var o = null;
		try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
		return o && typeof o === 'object' ? o : {};
	}
	function apply(o) {
		CLS.forEach(function (c) {
			if (typeof o[c] !== 'boolean') return; // 고른 적 없는 설정은 페이지 HTML 그대로
			[].forEach.call(document.querySelectorAll('.wrap[data-point]'), function (w) { w.classList.toggle(c, o[c]); });
		});
		listeners.forEach(function (fn) { fn(); });
	}
	function set(cls, on) {
		if (CLS.indexOf(cls) < 0) return;
		var o = load();
		o[cls] = !!on;
		try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
		apply(o);
	}
	function has(cls) { return typeof load()[cls] === 'boolean'; }
	function get(cls) { return load()[cls]; } // true / false, 고른 적 없으면 undefined
	window.pvSetting = { set: set, get: get, has: has, onChange: function (fn) { listeners.push(fn); } };
	apply(load());
	window.addEventListener('storage', function (e) { if (e.key === KEY) apply(load()); });
})();

// 모두에게 보이는 설정 (common-claude/site.json) : 관리자의 "모두에게 적용"이 서버(/server/api/site.js)를 거쳐 이 파일을 바꾼다.
// 이 브라우저가 아직 못 본 새 설정이면 덮어쓴다. 관리자에서 고르기만 하고 적용하지 않은 값은 다음 새 설정이 나올 때까지 이 브라우저에만 남는다
(function () {
	var KEY = 'std-site', CLS = ['std-round', 'std-rectangle', 'std-dim'], listeners = [];
	var me = document.currentScript || document.querySelector('script[src*="pv_point.js"]');
	function ok(o) { return !!o && typeof o.v === 'number' && typeof o.point === 'string' && CLS.every(function (c) { return typeof o[c] === 'boolean'; }); }
	function seen() { // 마지막으로 본 모두의 설정. 없으면 null
		var o = null;
		try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
		return ok(o) ? o : null;
	}
	function use(o) {
		if (!ok(o)) return;
		try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
		window.pvPoint.set(o.point);
		CLS.forEach(function (c) { window.pvSetting.set(c, o[c]); });
		listeners.forEach(function (fn) { fn(); });
	}
	window.pvSite = { get: seen, use: use, onChange: function (fn) { listeners.push(fn); } };
	if (!me || !window.fetch) return;
	fetch(new URL('../site.json', me.src).href, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (o) {
		var old = seen();
		if (ok(o) && (!old || o.v > old.v)) use(o);
	}).catch(function () {}); // 못 읽으면 지금 화면 그대로
})();
