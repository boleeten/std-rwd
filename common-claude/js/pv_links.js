/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요. (실서버 주소는 개발자가 연결한다)
   페이지 링크 목록 : 미리보기 페이지끼리 눌러서 오갈 수 있게 링크를 자동으로 건다.
   HTML 에는 실서버처럼 href="#" 를 그대로 두고, 이 파일이 화면에서만 주소를 넣는다.

   새 페이지를 만들면
   1) PAGES 에 한 줄 추가 (주소는 저장소 맨 위 폴더 기준)
   2) 그 페이지로 가는 버튼이 있으면 LINKS 에 한 줄 추가
   3) 새 페이지 HTML 맨 아래에 이 파일을 부른다
      <script src="../common-claude/js/pv_links.js"></script>
   ========================================================================== */
(function () {
	/* 1. 페이지 목록 : path 가 없으면 아직 안 만든 페이지 (링크를 걸지 않음) */
	var PAGES = {
		main:  { name: '메인',     path: 'main-claude/main_rwd.html' },
		cart:  { name: '장바구니', path: 'cart-claude/cart_rwd.html' },
		order: { name: '주문서',   path: '' },
		login: { name: '로그인',   path: '' },
		mypage:{ name: '마이페이지', path: '' }
	};

	/* 2. 링크 목록 : 누르는 곳(CSS 선택자) → 가는 페이지 */
	var LINKS = [
		{ where: '로고 (PC, 모바일)',           sel: '.head-wrap .logo a, .mo-head__logo a', page: 'main' },
		{ where: '모바일 홈 버튼',               sel: '.mo-head__home',                       page: 'main' },
		{ where: '헤더 장바구니 아이콘',         sel: '.head-util .cart a, .mo-head__util .cart a', page: 'cart' },
		{ where: '헤더 로그인 아이콘',           sel: '.head-util a:has(img[src*="ico-login"])',   page: 'login' },
		{ where: '헤더 마이페이지 아이콘',       sel: '.head-util a:has(img[src*="ico-mypage"])',  page: 'mypage' }
	];

	/* 저장소 맨 위 폴더 주소 : 이 파일(common-claude/js/)에서 두 단계 위 */
	var me = document.currentScript || document.querySelector('script[src*="pv_links.js"]');
	var root = new URL('../../', me.src);

	LINKS.forEach(function (l) {
		var p = PAGES[l.page];
		if (!p || !p.path) return;
		var els;
		try { els = document.querySelectorAll(l.sel); } catch (e) { return; }
		[].forEach.call(els, function (a) {
			var h = a.getAttribute('href');
			if (h && h !== '#') return;               // 이미 주소가 있으면 건드리지 않음
			a.setAttribute('href', new URL(p.path, root).href);
		});
	});

	/* 모바일 '이전 페이지' 버튼 : 브라우저 뒤로 가기 */
	[].forEach.call(document.querySelectorAll('.mo-head__back'), function (a) {
		a.addEventListener('click', function (e) {
			if (history.length > 1) { e.preventDefault(); history.back(); }
		});
	});

	window.pvLinks = { pages: PAGES, links: LINKS };
})();
