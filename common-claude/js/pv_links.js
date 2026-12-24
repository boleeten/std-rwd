/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요. (실서버 주소는 개발자가 연결한다)
   페이지 링크 목록 : 미리보기 페이지끼리 눌러서 오갈 수 있게 링크를 자동으로 걸고,
   첫 화면(index.html)의 페이지 목록도 이 목록으로 그린다.
   HTML 에는 실서버처럼 href="#" 를 그대로 두고, 이 파일이 화면에서만 주소를 넣는다.

   새 페이지를 만들면
   1) PAGES 에 한 줄 추가 : 주소(저장소 맨 위 폴더 기준), 묶음, 표시(반응형/PC/작업중), 설명
      → 첫 화면 목록에 자동으로 나온다
   2) 그 페이지로 가는 버튼이 있으면 LINKS 에 한 줄 추가
   3) 새 페이지 HTML 맨 아래에 이 파일을 부른다
      <script src="../common-claude/js/pv_links.js"></script>
   ========================================================================== */
(function () {
	/* 저장소 주소 : 첫 화면의 '코드 보기' 버튼에 쓴다 */
	var REPO = 'https://github.com/boleeten/std-rwd/blob/main/';

	/* 1. 첫 화면 목록의 묶음 (이 순서대로 나온다) */
	var GROUPS = ['전시', '장바구니', '주문', '마이페이지', '회원', '고객센터', '관리자'];

	/* 2. 페이지 목록 : 같은 묶음 안에서는 적은 순서대로 나온다
	      path 가 비어 있으면 아직 안 만든 페이지 (첫 화면에 안 나오고, 링크도 걸지 않음), group 이 비어 있으면 첫 화면에 안 나옴
	      sub 는 마이페이지 왼쪽 메뉴의 묶음 이름 (관리자 연결도의 마이페이지 박스가 이 순서대로 보여 준다)
	      lays 는 만든 레이아웃 { 이름: 파일 }. 연결도의 레이아웃 이름과 짝짓는다. 없는 이름은 '만들기 전'으로 보인다
	      tag : 'rwd' 반응형 / 'pc' PC / 'draft' 작업중 */
	var PAGES = {
		main:   { name: '패션 메인', group: '전시', tag: 'rwd', path: 'main-claude/main_rwd.html',
		          desc: 'PC 1024px 이상 / 태블릿 600~1023px / 모바일 599px 이하. 코너 11개, 각 코너는 다른 형태로 교체할 수 있는 구조.' },
		main2:  { name: '종합몰 메인', group: '전시', tag: 'rwd', path: 'main-claude/main2_rwd.html',
		          desc: '패션 메인과 다른 디자인의 메인. 같은 스타일가이드 사용. PC 1024px 이상 / 태블릿 600~1023px / 모바일 599px 이하. 코너 12개, 전체 카테고리·검색·최근 본 상품 레이어 포함.' },
		cate1:  { name: '대카테고리 페이지', group: '전시', tag: 'rwd', path: '', desc: '' }, // 카테고리 페이지는 단계마다 하나 (docs/page-link-editor.md 의 템플릿 01~03)
		cate2:  { name: '중카테고리 페이지', group: '전시', tag: 'rwd', path: '', desc: '' },
		cate3:  { name: '소카테고리 페이지', group: '전시', tag: 'rwd', path: '', desc: '' },
		search: { name: '검색결과', group: '전시', tag: 'rwd', path: '', desc: '' }, // 여기부터 brand, pdp 까지도 연결도(docs/page-link-editor.md)의 템플릿
		store:  { name: '특화매장', group: '전시', tag: 'rwd', path: '', desc: '' },
		plan:   { name: '기획전 인덱스', group: '전시', tag: 'rwd', path: '', desc: '' },
		planstore: { name: '기획전매장', group: '전시', tag: 'rwd', path: '', desc: '' },
		brand:  { name: '브랜드메인', group: '전시', tag: 'rwd', path: '', desc: '' },
		pdp:    { name: '상품상세', group: '전시', tag: 'rwd', path: '', desc: '' },
		cart:   { name: '장바구니', group: '장바구니', tag: 'rwd', path: 'cart-claude/cart_rwd.html', lays: { '01': 'cart-claude/cart_rwd.html' },
		          desc: '새 Figma 시안으로 다시 만든 반응형 장바구니. PC(1024 이상), 태블릿(600~1023), 모바일(599 이하). 품절 옵션, 배송그룹 상세 펼침, 모바일 하단 고정 결제바 포함.' },
		order:  { name: '주문서', group: '주문', tag: 'rwd', path: '', desc: '' },
		login:  { name: '로그인', group: '회원', tag: 'rwd', path: '', desc: '' },
		signup: { name: '회원가입', group: '회원', tag: 'rwd', path: '', desc: '' },
		withdraw: { name: '회원탈퇴', group: '회원', tag: 'rwd', path: '', desc: '' },
		cs:     { name: '고객센터', group: '고객센터', tag: 'rwd', path: '', desc: '' },
		mypage: { name: '마이페이지', group: '마이페이지', tag: 'rwd', path: '', desc: '' },
		myorder: { name: '주문 / 배송 조회', group: '마이페이지', sub: '나의 쇼핑', tag: 'rwd', path: '', desc: '' },
		mypay: { name: '추가 결제', group: '마이페이지', sub: '나의 쇼핑', tag: 'rwd', path: '', desc: '' },
		myproof: { name: '증빙 서류 발급', group: '마이페이지', sub: '나의 쇼핑', tag: 'rwd', path: '', desc: '' },
		mycoupon: { name: '쿠폰', group: '마이페이지', sub: '나의 혜택', tag: 'rwd', path: '', desc: '' },
		mypoint: { name: '포인트', group: '마이페이지', sub: '나의 혜택', tag: 'rwd', path: '', desc: '' },
		mydcpoint: { name: '할인포인트', group: '마이페이지', sub: '나의 혜택', tag: 'rwd', path: '', desc: '' },
		mydeposit: { name: '예치금', group: '마이페이지', sub: '나의 혜택', tag: 'rwd', path: '', desc: '' },
		mylike: { name: '좋아요', group: '마이페이지', sub: '나의 관심', tag: 'rwd', path: '', desc: '' },
		myrestock: { name: '재입고 알림 내역', group: '마이페이지', sub: '나의 관심', tag: 'rwd', path: '', desc: '' },
		myreview: { name: '상품 후기', group: '마이페이지', sub: '나의 활동', tag: 'rwd', path: '', desc: '' },
		myqna: { name: '상품 Q&A 내역', group: '마이페이지', sub: '나의 활동', tag: 'rwd', path: '', desc: '' },
		myinquiry: { name: '1:1 문의 내역', group: '마이페이지', sub: '나의 활동', tag: 'rwd', path: '', desc: '' },
		myevent: { name: '이벤트 참여 / 당첨내역', group: '마이페이지', sub: '나의 활동', tag: 'rwd', path: '', desc: '' },
		myinfo: { name: '회원정보 변경', group: '마이페이지', sub: '나의 정보', tag: 'rwd', path: '', desc: '' },
		admin:  { name: '관리자 (UI 데모)', group: '관리자', tag: 'pc', path: 'admin-claude/admin.html',
		          desc: 'Gmail 컨셉의 관리자 화면. 메인 코너 목록, 등록/관리 팝업 4종(이미지, 바로가기, 상품, 기획전), GNB 메뉴(대·중·소카테고리명), 사이트 설정. GNB 메뉴와 사이트 설정은 저장하면 모든 방문자에게 보이고, 나머지는 저장 기능 없음.' }
	};

	/* 2-1. 카테고리 메뉴의 자동 연결 : 대·중·소 순서. 관리자에서 따로 고르지 않은 카테고리는 이 페이지로 간다 (pv_gnb.js, admin.js 가 쓴다).
	        위 cate1~3 의 path 를 채우면 카테고리 전체가 한 번에 연결된다 */
	var CATE = ['cate1', 'cate2', 'cate3'];

	/* 3. 링크 목록 : 누르는 곳(CSS 선택자) → 가는 페이지
	      slot 이 있는 줄은 관리자 > 페이지·링크 > 연결도 보기에서 고른 메인이 먼저다 (pv_flow.js). page 는 그 파일을 못 읽었을 때의 기본값 */
	var LINKS = [
		{ where: '종합몰 메인의 로고 (아래 줄보다 먼저)', sel: '.tp-mall .logo a, .tp-mall .mo-head__logo a', page: 'main2', slot: 'gnb.logo' },
		{ where: '로고 (PC, 모바일)',           sel: '.head-wrap .logo a, .mo-head__logo a', page: 'main', slot: 'gnb.logo' },
		{ where: '모바일 홈 버튼',               sel: '.mo-head__home',                       page: 'main', slot: 'gnb.mhome' },
		{ where: '헤더 장바구니 아이콘',         sel: '.head-util .cart a, .mo-head__util .cart a', page: 'cart' },
		{ where: '헤더 로그인 아이콘',           sel: '.head-util a:has(img[src*="ico-login"])',   page: 'login' },
		{ where: '헤더 마이페이지 아이콘',       sel: '.head-util a:has(img[src*="ico-mypage"])',  page: 'mypage' }
	];

	/* 4. 수정 도구로 저장한 링크 : 메인의 "AI로 수정하기"에서 요소를 고르고 링크를 저장하면 서버(/server/api/link.js)가 이 목록만 바꾼다.
	      한 줄에 하나, JSON 형식. at 은 링크가 있는 페이지, page 는 가는 페이지(둘 다 위 PAGES 의 이름), url 은 직접 넣은 주소.
	      아래 두 표시 줄(@saved-links)은 지우지 않는다 */
	/* @saved-links-start */
	var SAVED_LINKS = [];
	/* @saved-links-end */

	/* 저장소 맨 위 폴더 주소 : 이 파일(common-claude/js/)에서 두 단계 위 */
	var me = document.currentScript || document.querySelector('script[src*="pv_links.js"]');
	var root = new URL('../../', me.src);

	/* 지금 연 페이지 이름 : 두 메인은 코너 번호(module_N)가 같아서, 저장한 링크는 저장한 페이지에만 건다 */
	var HERE = Object.keys(PAGES).filter(function (k) { return PAGES[k].path && new URL(PAGES[k].path, root).pathname === location.pathname; })[0] || '';

	function hrefOf(l) {
		if (l.url) return /^\s*javascript:/i.test(l.url) ? '' : l.url;
		var p = PAGES[l.page];
		return p && p.path ? new URL(p.path, root).href : '';
	}
	// force : 수정 도구로 저장한 링크는 HTML 에 적힌 주소보다 먼저
	function link(l, force) {
		var href = hrefOf(l);
		if (!href) return;
		var els;
		try { els = document.querySelectorAll(l.sel); } catch (e) { return; }
		[].forEach.call(els, function (a) {
			var h = a.getAttribute('href');
			if (!force && h && h !== '#') return;     // 이미 주소가 있으면 건드리지 않음
			a.setAttribute('href', href);
		});
	}
	LINKS.forEach(function (l) { link(l, false); });
	function applySaved() { SAVED_LINKS.forEach(function (l) { if ((l.at || 'main') === HERE) link(l, true); }); }
	applySaved();

	/* 모바일 '이전 페이지' 버튼 : 브라우저 뒤로 가기 */
	[].forEach.call(document.querySelectorAll('.mo-head__back'), function (a) {
		a.addEventListener('click', function (e) {
			if (history.length > 1) { e.preventDefault(); history.back(); }
		});
	});

	window.pvLinks = { here: HERE, repo: REPO, groups: GROUPS, pages: PAGES, cate: CATE, links: LINKS, saved: SAVED_LINKS, applySaved: applySaved, hrefOf: hrefOf, url: function (path) { return new URL(path, root).href; } };
})();
