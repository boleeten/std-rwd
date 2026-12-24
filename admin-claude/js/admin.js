/* ==========================================================================
   [신규] 관리자 UI 데모 (미리보기 전용 · 실서버에 올리지 않음)
   - 저장되는 것은 GNB 메뉴 관리와 사이트 설정뿐이다. 나머지는 이 화면에서만 보이고 새로고침하면 처음으로 돌아간다.
   - 데이터는 아래 견본(DATA)이다. 실제로는 data/main.json 등에서 읽는다 (admin-plan.md 3장).
   ========================================================================== */
(function () {
	'use strict';

	var IMG = '../main-claude/img/';
	var AIMG = 'img/';

	/* ----------------------------------------------------------------------
	   견본 데이터
	   pop : banner(이미지 등록/관리) / shortcut(바로가기) / product(상품 관리) / event(기획전 관리)
	   ---------------------------------------------------------------------- */
	function gd(img, n) {
		var out = [];
		for (var i = 1; i <= n; i++) out.push({ brand: 'BURBERRY', name: 'BURBERRY 금장 패딩 남성용 봄버 숏 패딩 블랙퍼 점퍼 자켓 무스터클', price: '150,000', img: IMG + img + '_' + i + (img === 'gds_md' && (i === 1 || i === 3) ? '.jpg' : '.png') });
		return out;
	}
	function bn(pc, mo, title, sub) {
		return { pc: pc, mo: mo || pc, title: title || '', sub: sub || '', link: 'url', url: '', page: '', text: true, color: 'black', tab: 'pc' };
	}
	var CATS = ['아우터', '니트', '티셔츠', '가방', '슈즈', '액세서리', '뷰티', '리빙', '키즈', '스포츠'];

	var corners = [
		{ name: '메인 배너', type: '자율배너', pop: 'banner', show: true, max: 10,
		  items: [bn(AIMG + 'sample-bn1.jpg', null, '나를 빛나게 해 줄 필요한 순간', '26 S/S 신상품'), bn(AIMG + 'sample-bn2.jpg', null, '자유로운 감성을 담은', '라이팅 컬렉션'), bn(AIMG + 'sample-bn3.jpg', null, '경이로운 모든 순간', '홈 스타일링')] },
		{ name: '카테고리 바로가기', type: '바로가기', pop: 'shortcut', show: true, max: 10,
		  items: CATS.map(function (c, i) { var b = bn(IMG + 'ctg_' + (i + 1) + ([3, 4, 5, 7, 8].indexOf(i) > -1 ? '.png' : '.jpg')); b.title = c; b.link = 'page'; b.page = ''; return b; }) },
		{ name: 'MD 추천', type: '쇼핑상품', sub: 'Swiper · 탭 8개', pop: 'product', show: true, max: 12,
		  tabs: ['전체', '아우터', '니트/티셔츠', '가전/가구', '하의', '원피스', '블라우스', '셔츠'], items: gd('gds_md', 6) },
		{ name: '브랜드 특가', type: '기획전', sub: '상품형', pop: 'event', show: true, max: 3,
		  items: [
			{ img: IMG + 'deal_bn_1.jpg', title: 'ESCADA 윈터 특가', sub: '최대 50% 할인', date: '2026.12.01 ~ 2026.12.31', color: 'white' },
			{ img: IMG + 'deal_bn_2.jpg', title: 'PRADA 시즌오프', sub: '단 2주간의 혜택', date: '2026.12.10 ~ 2026.12.24', color: 'white' },
			{ img: IMG + 'deal_bn_3.jpg', title: 'DIOR 뷰티 위크', sub: '구매 금액별 사은품', date: '2026.12.15 ~ 2026.12.31', color: 'black' }
		  ] },
		{ name: '띠배너 1', type: '띠배너', pop: 'banner', show: true, max: 1, items: [bn(IMG + 'band_1.png', null, '신규 회원 첫 구매 10% 쿠폰', '')] },
		{ name: '장바구니 인기', type: '쇼핑상품', sub: '목록형', pop: 'product', show: true, max: 8, items: gd('gds_cart', 8) },
		{ name: '패션 스타일', type: '영상', sub: '상품형', pop: 'product', video: true, show: true, max: 4, items: gd('gds_style', 4) },
		{ name: '품절 임박', type: '쇼핑상품', sub: '글자 탭 6개', pop: 'product', show: true, max: 6,
		  tabs: ['르메메', '파사드패턴', '마인드브릿지', '메무아', '시슬리', '이바나헬싱키'], items: gd('gds_sold', 6) },
		{ name: '띠배너 2', type: '띠배너', pop: 'banner', show: false, max: 1, items: [bn(IMG + 'band_2.png', null, '무료배송 이벤트', '')] },
		{ name: '브랜드 추천', type: '기획전', sub: '단일형', pop: 'event', show: true, max: 1,
		  items: [{ img: IMG + 'plan_1.jpg', title: '새 계절의 아름다운 새 계절', sub: '고객사은 대잔치', date: '2026.12.01 ~ 2026.12.31', color: 'black' }] },
		{ name: '단독 상품', type: '쇼핑상품', sub: 'Swiper', pop: 'product', show: true, max: 4, items: gd('gds_only', 4) }
	];
	// 탭 코너는 탭마다 상품 목록이 따로 있다
	corners.forEach(function (c) {
		if (c.tabs) { c.tabItems = c.tabs.map(function () { return clone(c.items); }); delete c.items; }
	});


	/* ----------------------------------------------------------------------
	   공통 도구
	   ---------------------------------------------------------------------- */
	function $(s, p) { return (p || document).querySelector(s); }
	function $$(s, p) { return [].slice.call((p || document).querySelectorAll(s)); }
	function clone(o) { return JSON.parse(JSON.stringify(o)); }
	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	var PAGES = (window.pvLinks && window.pvLinks.pages) || {};
	function pageName(id) { return PAGES[id] ? PAGES[id].name : ''; }

	var toastTimer;
	function toast(msg) {
		var t = $('#admToast');
		t.textContent = msg;
		t.classList.add('is-on');
		clearTimeout(toastTimer);
		toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
	}

	/* 끌어서 순서 바꾸기 : 손잡이를 누른 채 위아래로 움직인다 (마우스·터치 공통) */
	function sortable(box, itemSel, handleSel, onEnd) {
		var drag = null, moved = false;
		box.addEventListener('pointerdown', function (e) {
			var h = e.target.closest(handleSel);
			if (!h || !box.contains(h) || e.button !== 0) return;
			drag = h.closest(itemSel);
			moved = false;
			drag.classList.add('is-drag');
			document.body.style.userSelect = 'none';
			e.preventDefault();
		});
		document.addEventListener('pointermove', function (e) {
			if (!drag) return;
			var sibs = $$(itemSel, drag.parentNode).filter(function (el) { return el !== drag && el.parentNode === drag.parentNode; });
			var before = null;
			for (var k = 0; k < sibs.length; k++) {
				var r = sibs[k].getBoundingClientRect();
				if (e.clientY < r.top + r.height / 2) { before = sibs[k]; break; }
			}
			if (drag.nextElementSibling !== before) { drag.parentNode.insertBefore(drag, before); moved = true; }
		});
		document.addEventListener('pointerup', function () {
			if (!drag) return;
			drag.classList.remove('is-drag');
			document.body.style.userSelect = '';
			drag = null;
			if (moved) onEnd($$(itemSel, box).map(function (el) { return +el.getAttribute('data-i'); }));
		});
	}
	function reorder(arr, order) { var c = arr.slice(); order.forEach(function (from, to) { arr[to] = c[from]; }); }

	/* ----------------------------------------------------------------------
	   왼쪽 메뉴
	   ---------------------------------------------------------------------- */
	// v : 화면, t : 코너 종류 (Gmail 의 라벨처럼 그 종류만 모아 본다)
	function showView(v, t) {
		$$('.adm-nav__btn').forEach(function (x) { if (t ? x.getAttribute('data-type') === t : x.getAttribute('data-view') === v) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
		$$('.adm-view').forEach(function (s) { s.hidden = s.getAttribute('data-view') !== v; });
		$('#admCont').scrollTop = 0;
	}
	$$('.adm-nav__btn[data-view]').forEach(function (b) {
		b.addEventListener('click', function () {
			showView(b.getAttribute('data-view'));
			if (b.getAttribute('data-view') === 'main') filter(word, '');
		});
	});
	$('#typeList').innerHTML = corners.map(function (c) { return c.type; }).filter(function (t, i, a) { return a.indexOf(t) === i; }).map(function (t) {
		return '<li><button type="button" class="adm-nav__btn adm-nav__btn--lab" data-type="' + t + '"><svg class="adm-ic" aria-hidden="true"><use href="#ic-label"/></svg><span>' + t + '</span><b>' + corners.filter(function (c) { return c.type === t; }).length + '</b></button></li>';
	}).join('');
	$('#typeList').addEventListener('click', function (e) {
		var b = e.target.closest('[data-type]');
		if (!b) return;
		showView('main', b.getAttribute('data-type'));
		filter(word, b.getAttribute('data-type'));
	});
	$('#admMenu').addEventListener('click', function () {
		var fold = $('#adm').classList.toggle('is-fold');
		this.setAttribute('aria-expanded', String(!fold));
	});

	/* ----------------------------------------------------------------------
	   1. 메인 화면 관리 : 코너 목록
	   ---------------------------------------------------------------------- */
	function countOf(c) { return c.tabs ? c.tabItems.reduce(function (n, a) { return n + a.length; }, 0) : c.items.length; }
	// 줄에 보여 줄 내용 요약 : 배너·기획전은 제목, 상품은 첫 상품 이름
	function summary(c) {
		var list = c.tabs ? c.tabItems[0] : c.items;
		if (!list.length) return '<b>등록된 항목이 없습니다</b>';
		if (c.pop === 'product') return '<b>' + esc(list[0].name) + '</b>' + (list.length > 1 ? ' 외 ' + (list.length - 1) + '개' : '');
		var t = list.map(function (x) { return esc(String(x.title || '제목 없음').replace(/\n/g, ' ')); });
		return '<b>' + t[0] + '</b>' + (t.length > 1 ? ' - ' + t.slice(1).join(', ') : '');
	}
	var word = '', typ = '';
	function hit(c) {
		if (typ && c.type !== typ) return false;
		return !word || [c.name, c.type, c.sub].concat(c.tabs || []).join(' ').toLowerCase().indexOf(word) > -1;
	}
	function renderCorners() {
		$('#cornerList').innerHTML = corners.map(function (c, i) {
			var n = c.tabs ? c.tabItems[0].length : c.items.length;
			var cnt = c.tabs
				? '<b>' + countOf(c) + '</b>개 (탭 ' + c.tabs.length + '개)'
				: '<b>' + n + '</b> / ' + c.max + '개';
			return '<tr class="adm-row' + (c.show ? '' : ' is-off') + '" data-i="' + i + '"' + (hit(c) ? '' : ' hidden') + '>' +
				'<td><span class="adm-handle" aria-hidden="true" title="끌어서 순서 바꾸기"></span></td>' +
				'<td class="num">' + (i + 1) + '</td>' +
				'<td><button type="button" class="adm-row__open" data-open="' + i + '" data-tab="0" aria-haspopup="dialog">' + esc(c.name) + '</button></td>' +
				'<td><div class="adm-row__sum"><span class="adm-lab">' + esc(c.type) + (c.sub ? ' · ' + esc(c.sub.split(' · ')[0]) : '') + '</span>' + summary(c) + '</div>' +
					(c.tabs ? '<div class="adm-row__tabs">' + c.tabs.map(function (t, k) { return '<button type="button" data-open="' + i + '" data-tab="' + k + '" aria-haspopup="dialog">' + esc(t) + '</button>'; }).join('') + '</div>' : '') +
				'</td>' +
				'<td class="adm-row__cnt' + (!c.tabs && n > c.max ? ' is-over' : '') + '"><span>' + cnt + '</span><button type="button" class="adm-chipbtn" data-open="' + i + '" data-tab="0" tabindex="-1" aria-hidden="true">관리</button></td>' +
				'<td><label class="adm-row__show"><em>' + (c.show ? '노출' : '숨김') + '</em><span class="apop-tg"><input type="checkbox" data-show="' + i + '"' + (c.show ? ' checked' : '') + ' aria-label="' + esc(c.name) + ' 노출"></span></label></td>' +
			'</tr>';
		}).join('');
		syncRows();
	}
	// 도구줄 : 노출 개수
	function syncRows() {
		var vis = corners.filter(hit);
		$('#rowInfo').textContent = '코너 ' + corners.length + '개 중 ' + (word || typ ? vis.length + '개 보기' : corners.filter(function (c) { return c.show; }).length + '개 노출');
		$('#rowEmpty').hidden = vis.length > 0;
		$('#cnt-main').textContent = corners.length;
	}
	var cornerBox = $('#cornerList');
	cornerBox.addEventListener('change', function (e) {
		var i = e.target.getAttribute('data-show'), tr = e.target.closest('tr');
		if (i == null) return;
		corners[i].show = e.target.checked;
		tr.classList.toggle('is-off', !e.target.checked);
		$('.adm-row__show em', tr).textContent = e.target.checked ? '노출' : '숨김';
		syncRows();
	});
	cornerBox.addEventListener('click', function (e) {
		var b = e.target.closest('[data-open]');
		if (b) { openPop(+b.getAttribute('data-open'), +b.getAttribute('data-tab'), b.tabIndex < 0 ? $('.adm-row__open', b.closest('tr')) : b); return; }
		// 메일처럼 줄의 빈 곳을 눌러도 열린다
		var tr = e.target.closest('tr');
		if (tr && !e.target.closest('label, input, .adm-handle, .adm-row__tabs')) openPop(+tr.getAttribute('data-i'), 0, $('.adm-row__open', tr));
	});
	sortable(cornerBox, 'tr', '.adm-handle', function (order) { reorder(corners, order); renderCorners(); });

	/* 검색 : 코너 이름, 종류, 탭 이름. 걸러 보는 동안은 순서를 바꿀 수 없다 */
	function filter(w, t) {
		word = w; typ = t;
		cornerBox.classList.toggle('is-search', !!(word || typ));
		renderCorners();
	}
	function search(v) {
		$('#admSearchDel').hidden = !v;
		filter(v.trim().toLowerCase(), typ);
		if (word) showView('main', typ);
	}
	$('#admSearch').addEventListener('input', function () { search(this.value); });
	$('#admSearchDel').addEventListener('click', function () { $('#admSearch').value = ''; search(''); $('#admSearch').focus(); });

	/* ----------------------------------------------------------------------
	   등록/관리 팝업
	   ---------------------------------------------------------------------- */
	var pop = $('#apop'), popList = $('#apopList'), popTop = $('#apopTop'), popBar = $('#apopBar');
	var cur = null; // { ci, tab, items(작업용 복사본), opener }

	var TOP = {
		banner: '<button type="button" class="apop-add apop-add--img" data-act="add">이미지 등록 (PC/Mobile 공통)</button>' +
			'<div class="apop-info"><p class="apop-info__warn">이미지 사이즈 - 세로형 824x1115, 정사각형 824x824, 가로형 824x443</p>' +
			'<p class="apop-info__sub">jpg, gif, png 형식으로 100MB 이하의 파일만 업로드할 수 있습니다.</p></div>',
		shortcut: '<button type="button" class="apop-add apop-add--img" data-act="add">이미지 등록 (PC/Mobile 공통)</button>' +
			'<div class="apop-info"><p class="apop-info__warn">이미지 사이즈 - 세로형 824x1115, 정사각형 824x824, 가로형 824x443</p>' +
			'<p class="apop-info__sub apop-info__sub--13">jpg, gif, png 형식으로 100MB 이하의 파일만 업로드할 수 있습니다.</p></div>',
		product: '<button type="button" class="apop-add" data-act="add">상품 등록하기</button>' +
			'<p class="apop-guide">- 등록된 상품은 아래 리스트 순서대로 진열되며, 모듈의 진열 개수를 초과한 상품은 보이지 않습니다.</p>',
		event: '<button type="button" class="apop-add" data-act="add">기획전 등록하기</button>' +
			'<p class="apop-guide">- 등록된 기획전은 아래 리스트 순서대로 진열되며, 모듈의 진열 개수를 초과한 기획전은 보이지 않습니다.</p>'
	};
	var TITLE = { banner: '이미지 등록/관리', shortcut: '바로가기 등록/관리', product: '상품 관리', event: '기획전 관리' };

	function openPop(ci, tab, opener) {
		var c = corners[ci];
		cur = { ci: ci, tab: tab, opener: opener, items: clone(c.tabs ? c.tabItems[tab] : c.items) };
		var title = TITLE[c.pop];
		if (c.tabs) title = '(' + c.tabs[tab] + ') ' + title;
		$('#apopTitle').textContent = title;
		popTop.innerHTML = TOP[c.pop] + (c.video ? '<p class="apop-note">※ 영상 등록 화면은 Figma에 없어 빠져 있습니다. 여기서는 영상 옆에 보이는 상품만 관리합니다.</p>' : '');
		popBar.className = 'apop-bar' + (c.pop === 'event' ? ' apop-bar--end' : '');
		popBar.innerHTML = c.pop === 'product'
			? '<label class="apop-chk"><input type="checkbox" data-act="all"><i aria-hidden="true"></i>전체선택</label><span class="apop-bar__line" aria-hidden="true"></span><button type="button" class="apop-txtbtn" data-act="delsel">선택삭제</button>'
			: c.pop === 'event' ? '<button type="button" class="apop-txtbtn apop-txtbtn--u" data-act="delall">전체삭제</button>' : '';
		renderList();
		pop.hidden = false;
		document.body.style.overflow = 'hidden';
		$('.apop-body', pop).scrollTop = 0;
		$('.apop-close', pop).focus();
	}
	function closePop() {
		pop.hidden = true;
		document.body.style.overflow = '';
		if (cur && cur.opener && document.contains(cur.opener)) cur.opener.focus();
		cur = null;
	}

	function colorRadio(i, color, label) {
		return '<div class="apop-color" role="radiogroup" aria-label="' + label + '">' +
			'<label class="is-black"><input type="radio" name="clr' + i + '" value="black" data-f="color"' + (color === 'black' ? ' checked' : '') + ' aria-label="검정"><i></i></label>' +
			'<label class="is-white"><input type="radio" name="clr' + i + '" value="white" data-f="color"' + (color === 'white' ? ' checked' : '') + ' aria-label="흰색"><i></i></label>' +
		'</div>';
	}

	function cardImg(it, i, kind) {
		var mo = it.tab === 'mo';
		var src = mo ? it.mo : it.pc;
		var titleField = kind === 'shortcut'
			? '<textarea class="apop-inp" data-f="title" rows="2" placeholder="Title을 입력하세요." aria-label="Title"' + (it.text ? '' : ' disabled') + '>' + esc(it.title) + '</textarea>'
			: '<input type="text" class="apop-inp" data-f="title" value="' + esc(it.title) + '" placeholder="Title을 입력하세요." aria-label="Title"' + (it.text ? '' : ' disabled') + '>' +
			  '<input type="text" class="apop-inp" data-f="sub" value="' + esc(it.sub) + '" placeholder="Sub Title을 입력하세요." aria-label="Sub Title"' + (it.text ? '' : ' disabled') + '>';
		var linkField = it.link === 'page'
			? '<div class="apop-pick"><span class="apop-pick__txt' + (it.page ? ' is-val' : '') + '">' + (it.page ? esc(pageName(it.page)) : '링크를 선택해주세요.') + '</span><button type="button" class="apop-pick__btn" data-act="pick" aria-haspopup="dialog">링크선택</button></div>'
			: '<input type="text" class="apop-inp" data-f="url" value="' + esc(it.url) + '" placeholder="URL을 입력하세요." aria-label="URL">';
		return '<li class="apop-card apop-card--img" data-i="' + i + '">' +
			'<div class="apop-card__drag" title="끌어서 순서 바꾸기"><span class="ir">순서 바꾸기</span></div>' +
			'<div class="apop-card__body">' +
				'<div class="apop-img' + (mo ? ' is-mo' : '') + '">' +
					'<span class="apop-img__shape" aria-hidden="true"></span>' +
					'<div class="apop-img__tabs" role="tablist" aria-label="이미지 구분">' +
						'<button type="button" role="tab" class="apop-img__tab" data-act="tab" data-v="pc" aria-selected="' + !mo + '">PC</button>' +
						'<button type="button" role="tab" class="apop-img__tab" data-act="tab" data-v="mo" aria-selected="' + mo + '">모바일</button>' +
					'</div>' +
					'<div class="apop-img__pic"><img src="' + esc(src) + '" alt="' + (mo ? '모바일' : 'PC') + ' 이미지"' + (/band_/.test(src) ? ' class="is-contain"' : '') + '>' +
						'<button type="button" class="apop-img__chg" data-act="chg">변경</button></div>' +
				'</div>' +
				'<div class="apop-card__fields">' +
					'<div class="apop-card__inputs">' + titleField +
						'<div class="apop-card__link">' +
							'<select class="apop-sel" data-f="link" aria-label="링크 방식"><option value="url"' + (it.link === 'url' ? ' selected' : '') + '>URL입력</option><option value="page"' + (it.link === 'page' ? ' selected' : '') + '>링크선택</option></select>' +
							linkField +
						'</div>' +
					'</div>' +
					'<div class="apop-opt">' +
						'<label class="apop-opt__lab">텍스트 노출 <span class="apop-tg"><input type="checkbox" data-f="text"' + (it.text ? ' checked' : '') + '></span></label>' +
						'<span class="apop-opt__line" aria-hidden="true"></span>' +
						colorRadio(i, it.color, '텍스트 컬러') +
					'</div>' +
				'</div>' +
				'<button type="button" class="apop-del" data-act="del" aria-label="삭제"></button>' +
			'</div>' +
		'</li>';
	}
	function cardGd(it, i) {
		return '<li class="apop-card apop-card--gd" data-i="' + i + '">' +
			'<div class="apop-card__drag" title="끌어서 순서 바꾸기"><span class="ir">순서 바꾸기</span></div>' +
			'<label class="apop-chk"><input type="checkbox" data-f="chk"' + (it.chk ? ' checked' : '') + ' aria-label="' + esc(it.name) + ' 선택"><i aria-hidden="true"></i></label>' +
			'<span class="apop-thumb"><img src="' + esc(it.img) + '" alt=""></span>' +
			'<div class="apop-gd"><p class="apop-gd__brd">' + esc(it.brand) + '</p><p class="apop-gd__name">' + esc(it.name) + '</p><p class="apop-gd__prc">' + esc(it.price) + '원</p></div>' +
			'<button type="button" class="apop-card__x" data-act="del" aria-label="삭제"></button>' +
		'</li>';
	}
	function cardEv(it, i) {
		return '<li class="apop-card apop-card--ev" data-i="' + i + '">' +
			'<div class="apop-card__drag" title="끌어서 순서 바꾸기"><span class="ir">순서 바꾸기</span></div>' +
			'<div class="apop-ev">' +
				'<div class="apop-ev__main"><span class="apop-thumb"><img src="' + esc(it.img) + '" alt=""></span>' +
					'<div class="apop-ev__txt"><div><p class="apop-ev__tit">' + esc(it.title) + '</p><p class="apop-ev__sub">' + esc(it.sub) + '</p></div><p class="apop-ev__date">' + esc(it.date) + '</p></div></div>' +
				'<div class="apop-ev__side"><button type="button" class="apop-del" data-act="del" aria-label="삭제"></button>' +
					'<div class="apop-ev__color">텍스트 컬러' + colorRadio(i, it.color, '텍스트 컬러') + '</div></div>' +
			'</div>' +
		'</li>';
	}
	function renderList() {
		var kind = corners[cur.ci].pop;
		popList.innerHTML = cur.items.length
			? cur.items.map(function (it, i) { return kind === 'product' ? cardGd(it, i) : kind === 'event' ? cardEv(it, i) : cardImg(it, i, kind); }).join('')
			: '<li class="apop-empty">등록된 항목이 없습니다. 위의 등록 버튼으로 추가하세요.</li>';
		syncAll();
		$$('.apop-sel', popList).forEach(function (s) { s.classList.add('is-val'); });
	}
	function syncAll() {
		var all = $('[data-act="all"]', popBar);
		if (!all) return;
		var n = cur.items.filter(function (x) { return x.chk; }).length;
		all.checked = n > 0 && n === cur.items.length;
		$('[data-act="delsel"]', popBar).disabled = n === 0;
	}
	function itemOf(el) { var li = el.closest('[data-i]'); return li ? +li.getAttribute('data-i') : -1; }

	// 입력값을 작업용 복사본에 바로 적는다
	popList.addEventListener('input', function (e) {
		var f = e.target.getAttribute('data-f'), i = itemOf(e.target);
		if (i < 0 || !f) return;
		if (f === 'title' || f === 'sub' || f === 'url') cur.items[i][f] = e.target.value;
	});
	popList.addEventListener('change', function (e) {
		var f = e.target.getAttribute('data-f'), i = itemOf(e.target);
		if (i < 0 || !f) return;
		var it = cur.items[i];
		if (f === 'text') {
			it.text = e.target.checked;
			$$('[data-f="title"],[data-f="sub"]', e.target.closest('li')).forEach(function (x) { x.disabled = !it.text; });
		} else if (f === 'color') it.color = e.target.value;
		else if (f === 'link') { it.link = e.target.value; renderList(); }
		else if (f === 'chk') { it.chk = e.target.checked; syncAll(); }
	});
	popList.addEventListener('click', function (e) {
		var b = e.target.closest('[data-act]');
		if (!b) return;
		var act = b.getAttribute('data-act'), i = itemOf(b);
		if (act === 'del') { cur.items.splice(i, 1); renderList(); }
		else if (act === 'tab') { cur.items[i].tab = b.getAttribute('data-v'); renderList(); var t = $('[data-i="' + i + '"] [data-v="' + cur.items[i].tab + '"]', popList); if (t) t.focus(); }
		else if (act === 'chg') { pickFile(i); }
		else if (act === 'pick') { openLink(i, b); }
	});
	sortable(popList, '.apop-card', '.apop-card__drag', function (order) { reorder(cur.items, order); renderList(); });

	popBar.addEventListener('change', function (e) {
		if (e.target.getAttribute('data-act') !== 'all') return;
		cur.items.forEach(function (x) { x.chk = e.target.checked; });
		renderList();
	});
	popBar.addEventListener('click', function (e) {
		var act = e.target.getAttribute('data-act');
		if (act === 'delsel') { cur.items = cur.items.filter(function (x) { return !x.chk; }); renderList(); }
		if (act === 'delall' && cur.items.length && confirmDemo('기획전을 모두 지울까요?')) { cur.items = []; renderList(); }
	});
	function confirmDemo(msg) { return window.confirm(msg + '\n(데모 화면이라 실제로 지워지지 않습니다)'); }

	// 등록하기 : 상품·기획전 선택 팝업은 Figma에 없어 견본 1개를 바로 넣는다
	popTop.addEventListener('click', function (e) {
		if (e.target.getAttribute('data-act') !== 'add') return;
		var c = corners[cur.ci];
		if (c.pop === 'product') cur.items.push({ brand: 'NEW BRAND', name: '새로 등록한 상품 (견본)', price: '99,000', img: IMG + 'gds_plan_' + (cur.items.length % 8 + 1) + '.png' });
		else if (c.pop === 'event') cur.items.push({ img: IMG + 'plan_' + (cur.items.length % 3 + 1) + '.jpg', title: '새로 등록한 기획전 (견본)', sub: '부제를 넣는 자리', date: '2027.01.01 ~ 2027.01.31', color: 'black' });
		else { pickFile(-1); return; }
		renderList();
		toast(c.pop === 'product' ? '상품 선택 화면은 디자인이 없어 견본 상품을 넣었습니다' : '기획전 선택 화면은 디자인이 없어 견본 기획전을 넣었습니다');
		var last = popList.lastElementChild; if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	});

	// 이미지 고르기 : 내 컴퓨터 이미지를 미리보기로만 보여 준다 (올리지 않음)
	var fileInp = document.createElement('input');
	fileInp.type = 'file'; fileInp.accept = 'image/jpeg,image/gif,image/png'; fileInp.className = 'apop-img__file'; fileInp.setAttribute('aria-hidden', 'true'); fileInp.tabIndex = -1;
	document.body.appendChild(fileInp);
	var fileFor = -1;
	function pickFile(i) { fileFor = i; fileInp.value = ''; fileInp.click(); }
	fileInp.addEventListener('change', function () {
		var f = fileInp.files[0];
		if (!f || !cur) return;
		if (f.size > 100 * 1024 * 1024) { toast('100MB 이하의 파일만 올릴 수 있습니다'); return; }
		var url = URL.createObjectURL(f);
		if (fileFor < 0) { cur.items.push(bn(url)); if (corners[cur.ci].pop === 'shortcut') { cur.items[cur.items.length - 1].link = 'page'; } }
		else { var it = cur.items[fileFor]; it[it.tab] = url; }
		renderList();
		if (fileFor < 0) { var last = popList.lastElementChild; if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
	});

	// 확인 : 코너 데이터에 반영 (저장은 아님)
	pop.addEventListener('click', function (e) {
		var act = e.target.getAttribute('data-act');
		if (act === 'close' || e.target === pop) closePop();
		if (act === 'ok') {
			var c = corners[cur.ci];
			cur.items.forEach(function (x) { delete x.chk; });
			if (c.tabs) c.tabItems[cur.tab] = cur.items; else c.items = cur.items;
			var name = c.name;
			renderCorners();
			cur.opener = $('[data-open="' + cur.ci + '"][data-tab="' + cur.tab + '"]');
			closePop();
			toast(name + ' 내용을 바꿨습니다 (데모라 저장되지 않음)');
		}
	});

	/* 링크선택 (임시) : pv_links.js 의 페이지 목록 */
	var linkPop = $('#apopLink'), linkFor = -1, linkOpener = null;
	function openLink(i, opener) {
		linkFor = i; linkOpener = opener;
		$('#apopLinkList').innerHTML = Object.keys(PAGES).map(function (k) {
			var p = PAGES[k];
			return '<li><button type="button" data-page="' + k + '"' + (p.path ? '' : ' disabled') + '>' + esc(p.name) + '<small>' + (p.path ? esc(p.path) : '만들기 전') + '</small></button></li>';
		}).join('');
		linkPop.hidden = false;
		var first = $('#apopLinkList button:not(:disabled)'); if (first) first.focus();
	}
	function closeLink() { linkPop.hidden = true; if (linkOpener && document.contains(linkOpener)) linkOpener.focus(); }
	linkPop.addEventListener('click', function (e) {
		var b = e.target.closest('[data-page]');
		if (b) { cur.items[linkFor].page = b.getAttribute('data-page'); closeLink(); renderList(); return; }
		if (e.target.getAttribute('data-act') === 'linkclose' || e.target === linkPop) closeLink();
	});

	document.addEventListener('keydown', function (e) {
		if (e.key !== 'Escape') return;
		if (!linkPop.hidden) closeLink(); else if (!pop.hidden) closePop();
	});

	/* ----------------------------------------------------------------------
	   2. GNB 메뉴 관리 : "저장"을 누르면 서버(/server/api/gnb.js)가 common-claude/gnb.json 에 저장하고,
	      패션 메인, 종합몰 메인(전체 카테고리만), 장바구니가 그 파일로 메뉴를 그린다 (common-claude/js/pv_gnb.js)
	      카테고리는 트리로 입력한다 : 박스를 만들어 이름을 쓰고, 끌어서 순서와 단계(대·중·소)를 바꾼다
	   ---------------------------------------------------------------------- */
	(function () {
		var API = 'https://std-rwd-claude-edit.vercel.app/api/gnb'; // 암호를 묻지 않는다 (2026-12-23 디자이너 결정)
		var LIMIT = { menu: 12, name: 40 }; // 이름 글자 수. 서버와 같은 값
		var STEP = 28; // STEP : 한 단계 들여쓰기 (admin.css 의 .adm-tree 와 같은 값)
		var GNB = window.pvGnb;
		if (!GNB) return;
		var $save = $('#gnbSave'), $undo = $('#gnbUndo'), $state = $('#gnbState'), busy = false;
		var cates, shops, base, saved; // base : 불러온 메뉴의 번호(v), saved : 불러온 내용(바뀐 것이 있는지 비교)
		function row(name) { return { name: name, page: '', show: true }; }
		function node(name, d) { var n = row(name); n.d = d; n.open = false; return n; }
		function load() {
			var o = GNB.get();
			base = o ? o.v : 0;
			var tree = []; // 처음에는 모두 접어 대카테고리만 보인다 (node 의 open 이 false)
			(o ? o.cate : [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return { name: '대카테고리' + n, sub: [] }; })).forEach(function (m) {
				var n = node(m.name, 0); n.page = m.page || ''; n.show = m.show !== false;
				tree.push(n);
				m.sub.forEach(function (x) {
					var c = node(x.name, 1); c.page = x.page || '';
					tree.push(c);
					x.items.forEach(function (t) { var l = node(t.name, 2); l.page = t.page || ''; tree.push(l); });
				});
			});
			cates.set(tree);
			shops.set((o ? o.shop : ['기획전', '이벤트', 'SALE'].map(row)).map(function (m) { var n = node(m.name, 0); n.page = m.page || ''; n.show = m.show !== false; return n; }));
			saved = JSON.stringify(data());
			drawSave();
		}
		function data() { // 보낼 내용 : 이름 앞뒤 빈칸을 지운다
			function link(m) { return { name: m.name.trim(), page: m.page || '' }; }
			function menu(m) { var o = link(m); o.show = m.show !== false; return o; }
			var cate = [];
			cates.list().forEach(function (n) {
				var top = cate[cate.length - 1], o = n.d ? link(n) : menu(n);
				if (n.d === 0) { o.sub = []; cate.push(o); }
				else if (n.d === 1) { o.items = []; top.sub.push(o); }
				else top.sub[top.sub.length - 1].items.push(o);
			});
			return { cate: cate, shop: shops.list().map(menu) };
		}
		function dirty() { return JSON.stringify(data()) !== saved; }
		function drawSave() {
			var d = dirty();
			$state.textContent = busy ? '저장하는 중입니다.' : d ? '저장하지 않은 내용이 있습니다.' : base ? '지금 메뉴가 모든 방문자에게 적용되어 있습니다.' : '아직 저장한 메뉴가 없어 예시 메뉴가 보입니다. 저장하면 예시 중·소카테고리는 사라지고 여기 입력한 것만 나옵니다.';
			$save.disabled = busy || !d;
			$undo.hidden = !d; $undo.disabled = busy;
			$('#cnt-gnb').textContent = cates.list().filter(function (n) { return n.d === 0; }).length + shops.list().length;
		}
		var CATE = (window.pvLinks && window.pvLinks.cate) || []; // 단계별 자동 연결 페이지 (대·중·소)
		function pageOptions(sel, auto) { // auto : 카테고리면 단계 이름. 고르지 않으면 단계에 맞는 페이지로 자동 연결된다
			return '<option value="">' + (auto ? '자동 · ' + auto + ' 페이지' : '연결 안 함') + '</option>' + Object.keys(PAGES).filter(function (k) { return CATE.indexOf(k) < 0; }).map(function (k) {
				return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + (PAGES[k].path ? '' : ' disabled') + '>' + esc(PAGES[k].name) + (PAGES[k].path ? '' : ' (만들기 전)') + '</option>';
			}).join('');
		}
		function pageShow(m, auto) { // 노출은 대카테고리와 쇼핑 메뉴에만 있다
			return '<select class="apop-sel is-val" data-g="page" aria-label="이동할 페이지">' + pageOptions(m.page, auto) + '</select>' + (m.d ? '' :
				'<label class="apop-opt__lab">노출 <span class="apop-tg"><input type="checkbox" data-g="show"' + (m.show ? ' checked' : '') + '></span></label>');
		}

		/* 박스 목록 : 카테고리(3단계)와 쇼핑 메뉴(1단계)가 같이 쓴다
		   o : { max(가장 깊은 단계), lv(단계 이름), cnt(단계별 개수, 서버와 같은 값), add, fold(버튼), none(비었을 때 문구) } */
		function boxes($tree, o) {
			// tree : 보이는 순서대로 한 줄씩 { name, d(단계 0~2), page, show, open }. 바로 뒤에 이어지는 더 깊은 줄이 하위다
			var tree = [], cur = null; // cur : 마지막에 고치거나 옮긴 줄. 이름이 겹치면 이 줄에 안내한다
			function dups() { // 상위가 같은 줄끼리 이름이 겹치는 줄 { 줄 번호: 먼저 있던 줄 번호 } (앞뒤 빈칸, 영문 대소문자는 구분하지 않음)
				var seen = {}, list = {};
				tree.forEach(function (n, i) {
					var t = n.name.replace(/\s+/g, ' ').trim().toLowerCase(), k = parent(i) + '/' + t;
					if (t) (seen[k] = seen[k] || []).push(i);
				});
				Object.keys(seen).forEach(function (k) {
					var keep = seen[k].filter(function (i) { return tree[i] !== cur; })[0];
					if (seen[k].length > 1) seen[k].forEach(function (i) { if (i !== keep) list[i] = keep; });
				});
				return list;
			}
			function mark() { // 겹치는 줄에 빨간 테두리와 안내를 붙인다
				var bad = dups();
				$$('[data-i]', $tree).forEach(function (li) {
					var i = itemOf(li), on = i in bad, up = on ? parent(bad[i]) : -1, msg = $('.adm-tree__msg', li);
					var txt = !on ? '' : '중복됨 · ' + (up >= 0 ? '"' + (tree[up].name.trim() || '이름 없는 카테고리') + '" 아래에' : '같은 단계에') + ' 같은 이름이 있습니다. 다른 이름을 입력해 주세요.';
					li.classList.toggle('is-dup', on);
					$('[data-g="name"]', li).setAttribute('aria-invalid', on);
					if (msg.textContent !== txt) msg.textContent = txt;
				});
			}
			function end(i) { var k = i + 1; while (k < tree.length && tree[k].d > tree[i].d) k++; return k; } // 하위까지 포함한 묶음의 끝
			function deep(i) { return Math.max.apply(null, tree.slice(i, end(i)).map(function (n) { return n.d; })) - tree[i].d; } // 묶음 안의 하위 단계 수
			function parent(i) { var k = i - 1; while (k >= 0 && tree[k].d >= tree[i].d) k--; return k; }
			function prevSib(i) { var k = i - 1; while (k >= 0 && tree[k].d > tree[i].d) k--; return k >= 0 && tree[k].d === tree[i].d ? k : -1; }
			function nextSib(i) { var k = end(i); return k < tree.length && tree[k].d === tree[i].d ? k : -1; }
			function visible() { // 접힌 하위를 뺀 줄 번호
				var out = [], hide = 9;
				tree.forEach(function (n, i) { if (n.d > hide) return; hide = n.open ? 9 : n.d; out.push(i); });
				return out;
			}
			function move(i, to, d) { // i 번 묶음을 to 번 줄 앞(묶음을 빼기 전 번호)에 d 단계로 넣는다. 새 줄 번호를 돌려준다
				var len = end(i) - i, diff = d - tree[i].d, block = tree.splice(i, len);
				cur = block[0];
				if (to > i) to -= len;
				block.forEach(function (n) { n.d += diff; });
				tree.splice.apply(tree, [to, 0].concat(block));
				for (var p = parent(to); p >= 0; p = parent(p)) tree[p].open = true;
				return to;
			}
			function drawTree() {
				$tree.innerHTML = (tree.length ? '<li class="adm-tree__hd" aria-hidden="true"><span>이름</span><span>이동할 페이지</span></li>' : '') + (visible().map(function (i) {
					var n = tree[i], kids = end(i) - i - 1, nm = esc(n.name) || '이름 없는 카테고리', up = parent(i);
					var fold = n.d === o.max || (n.d === 1 && !kids) ? '<i class="adm-tree__dot" aria-hidden="true"></i>' :
						'<button type="button" class="adm-tree__fold" data-g="fold" aria-expanded="' + n.open + '" aria-label="' + nm + ' 하위 카테고리"></button>';
					return '<li class="adm-tree__li is-d' + n.d + (n.d === 0 && !n.show ? ' is-off' : '') + '" data-i="' + i + '"><div class="adm-tree__row">' +
						'<span class="adm-handle" aria-hidden="true" title="' + (o.max ? '끌어서 순서와 단계 바꾸기' : '끌어서 순서 바꾸기') + '"></span>' + fold +
						'<input type="text" class="apop-inp" data-g="name" maxlength="' + (n.d ? LIMIT.name : LIMIT.menu) + '" value="' + esc(n.name) + '" placeholder="' + o.lv[n.d] + '명" aria-label="' + o.lv[n.d] + '명' + (up >= 0 ? ' (' + esc(tree[up].name) + ' 하위)' : '') + '">' +
						'<span class="adm-tree__sp"></span>' + pageShow(n, o.auto && o.lv[n.d]) +
						'<button type="button" class="adm-tree__btn adm-tree__btn--add" data-g="kid" title="하위 카테고리 추가" aria-label="' + nm + ' 하위 카테고리 추가"' + (n.d === o.max ? ' disabled' : '') + '></button>' +
						'<button type="button" class="adm-tree__btn adm-tree__btn--more" data-g="menu" title="더보기" aria-label="' + nm + ' 더보기" aria-expanded="false"></button>' +
					'</div><p class="adm-tree__msg" aria-live="polite"></p></li>' + (n.d === 0 && n.open && !kids ? '<li class="adm-tree__none">하위 카테고리 없음</li>' : '');
				}).join('') || '<li class="adm-tree__none">' + o.none + '</li>');
				mark();
				if (!o.fold) return;
				var fold = tree.some(function (n, i) { return n.open && end(i) > i + 1; });
				$(o.fold).textContent = fold ? '모두 접기' : '모두 펼치기';
				$(o.fold).hidden = !tree.some(function (n) { return n.d; });
			}
			function focusRow(i, sel) {
				var li = $('[data-i="' + i + '"]', $tree), t = li && $(sel || '[data-g="name"]', li);
				if (t) { t.focus(); li.scrollIntoView({ block: 'nearest' }); }
			}
			function add(at, d) { // 빈 박스를 만들고 바로 이름을 쓰게 한다
				if (!o.max && tree.length >= o.cnt[0]) { toast(o.lv[0] + '는 ' + o.cnt[0] + '개까지 넣을 수 있습니다'); return; }
				tree.splice(at, 0, node('', d));
				for (var p = parent(at); p >= 0; p = parent(p)) tree[p].open = true;
				drawTree(); drawSave(); focusRow(at);
			}
			$(o.add).addEventListener('click', function () { add(tree.length, 0); });
			if (o.fold) $(o.fold).addEventListener('click', function () {
				var on = !tree.some(function (n, i) { return n.open && end(i) > i + 1; });
				tree.forEach(function (n, i) { n.open = on && end(i) > i + 1; });
				drawTree();
			});
			$tree.addEventListener('input', function (e) {
				if (e.target.getAttribute('data-g') !== 'name') return;
				cur = tree[itemOf(e.target)]; cur.name = e.target.value;
				e.target.classList.remove('is-err'); mark(); drawSave();
			});
			$tree.addEventListener('change', function (e) {
				var g = e.target.getAttribute('data-g'), n = tree[itemOf(e.target)];
				if (g === 'page') n.page = e.target.value;
				if (g === 'show') { n.show = e.target.checked; e.target.closest('li').classList.toggle('is-off', !n.show); }
				drawSave();
			});
			$tree.addEventListener('keydown', function (e) { // Enter : 같은 단계의 다음 박스를 만든다 (한글 조합 중의 Enter 는 제외)
				if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.target.getAttribute('data-g') !== 'name') return;
				e.preventDefault();
				var i = itemOf(e.target);
				if (tree[i].name.trim() && !(i in dups())) add(end(i), tree[i].d); // 이름이 비었거나 겹치면 먼저 고치게 한다
			});

			/* 더보기 메뉴 : 끌기 어려울 때(키보드 등) 같은 일을 한다 */
			function closeMenu(back) {
				var m = $('.adm-tree__menu', $tree); if (!m) return;
				var b = $('[data-g="menu"]', m.parentNode);
				m.parentNode.classList.remove('is-menu'); m.remove(); b.setAttribute('aria-expanded', 'false');
				if (back) b.focus();
			}
			function openMenu(b, i) {
				var li = b.closest('li'), kids = end(i) - i - 1, box = document.createElement('div');
				function item(g, txt, on) { return '<button type="button" data-g="' + g + '"' + (on ? '' : ' disabled') + '>' + txt + '</button>'; }
				box.className = 'adm-tree__menu';
				box.innerHTML = (o.max ? item('in', '하위 단계로 넣기', prevSib(i) >= 0 && tree[i].d + deep(i) < o.max) + item('out', '상위 단계로 빼기', tree[i].d > 0) : '') +
					item('up', '위로 이동', prevSib(i) >= 0) + item('down', '아래로 이동', nextSib(i) >= 0) +
					item('del', '삭제' + (kids ? ' (하위 ' + kids + '개 포함)' : ''), true);
				li.appendChild(box); li.classList.add('is-menu'); b.setAttribute('aria-expanded', 'true');
				box.scrollIntoView({ block: 'nearest' });
				$('button:not([disabled])', box).focus({ preventScroll: true });
			}
			document.addEventListener('click', function (e) { if (!$tree.contains(e.target) || !e.target.closest('.adm-tree__menu,[data-g="menu"]')) closeMenu(); });
			$tree.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
			$tree.addEventListener('click', function (e) {
				var b = e.target.closest('button[data-g]'); if (!b) return;
				var g = b.getAttribute('data-g'), i = itemOf(b), n = tree[i], to = i, s;
				if (g === 'menu') { var was = b.getAttribute('aria-expanded') === 'true'; closeMenu(); if (!was) openMenu(b, i); return; }
				if (g === 'fold') { n.open = !n.open; drawTree(); focusRow(i, '[data-g="fold"]'); return; }
				if (g === 'kid') { add(end(i), n.d + 1); return; }
				if (g === 'in') to = move(i, i, n.d + 1);
				if (g === 'out') to = move(i, end(parent(i)), n.d - 1);
				if (g === 'up') to = move(i, prevSib(i), n.d);
				if (g === 'down') { s = nextSib(i); to = move(i, end(s), n.d); }
				if (g === 'del') { tree.splice(i, end(i) - i); drawTree(); drawSave(); if (tree.length) focusRow(visible().filter(function (k) { return k <= i; }).pop(), '[data-g="menu"]'); else $(o.add).focus(); return; }
				drawTree(); drawSave(); focusRow(to, '[data-g="menu"]');
			});

			/* 끌기 : 위아래로 순서, 좌우로 단계(카테고리만). 놓일 자리를 파란 선과 이름표로 보여 준다 */
			(function () {
				var drag = null, $line = document.createElement('div'), $ghost = document.createElement('div'), $cont = $('#admCont');
				$line.className = 'adm-tree__line'; $ghost.className = 'adm-tree__ghost';
				function place() { // 지금 위치에서 놓을 수 있는 자리 찾기
					var last = end(drag.i), h = deep(drag.i);
					var rows = visible().filter(function (k) { return k < drag.i || k >= last; }), els = rows.map(function (k) { return $('[data-i="' + k + '"]', $tree); });
					var gap = 0, best = null;
					els.forEach(function (el, k) { var r = el.getBoundingClientRect(); if (drag.y > r.top + r.height / 2) gap = k + 1; });
					function range(g) { // 앞줄보다 한 단계까지만 깊게, 뒷줄의 상위가 바뀌지 않게
						if (g < 0 || g > rows.length) return null;
						var lo = g < rows.length ? tree[rows[g]].d : 0, hi = Math.min(g ? tree[rows[g - 1]].d + 1 : 0, o.max - h);
						return lo <= hi ? { g: g, lo: lo, hi: hi } : null;
					}
					for (var k = 0; k <= rows.length && !best; k++) best = range(gap - k) || range(gap + k);
					var d = Math.max(best.lo, Math.min(best.hi, tree[drag.i].d + Math.round((drag.x - drag.x0) / STEP)));
					drag.to = best.g < rows.length ? rows[best.g] : tree.length;
					drag.d = d;
					var up = best.g - 1; while (up >= 0 && tree[rows[up]].d >= d) up--;
					var box = $tree.getBoundingClientRect(), prev = els[best.g - 1], y;
					if (prev) { y = prev.getBoundingClientRect().bottom; if (prev.nextElementSibling && prev.nextElementSibling.classList.contains('adm-tree__none') && d === 0) y = prev.nextElementSibling.getBoundingClientRect().bottom; }
					else y = els[0] ? els[0].getBoundingClientRect().top : box.top + 8;
					$line.style.top = (y - box.top - 1) + 'px';
					$line.style.left = (34 + d * STEP) + 'px';
					$ghost.style.left = (drag.x + 14) + 'px'; $ghost.style.top = (drag.y + 10) + 'px';
					$ghost.lastChild.textContent = o.lv[d] + (d ? ' · ' + (tree[rows[up]].name || '이름 없음') + ' 하위' : '');
					$$('.is-into', $tree).forEach(function (el) { el.classList.remove('is-into'); });
					if (d) els[up].classList.add('is-into');
				}
				function start() {
					drag.on = true; closeMenu();
					if ($tree.contains(document.activeElement)) document.activeElement.blur();
					for (var k = drag.i; k < end(drag.i); k++) { var el = $('[data-i="' + k + '"]', $tree); if (el) el.classList.add('is-drag'); }
					$ghost.innerHTML = '<strong></strong><span></span>';
					$ghost.firstChild.textContent = tree[drag.i].name || '이름 없음';
					$tree.appendChild($line); document.body.appendChild($ghost); document.body.classList.add('is-tree-drag');
					scroll();
				}
				function scroll() { // 화면 끝에 가까우면 목록을 밀어 준다
					if (!drag || !drag.on) return;
					var r = $cont.getBoundingClientRect(), v = drag.y < r.top + 48 ? -8 : drag.y > r.bottom - 110 ? 8 : 0;
					if (v) { var t = $cont.scrollTop; $cont.scrollTop += v; if ($cont.scrollTop !== t) place(); }
					requestAnimationFrame(scroll);
				}
				function stop(drop) {
					if (!drag) return;
					var g = drag; drag = null;
					document.body.style.userSelect = '';
					if (!g.on) return;
					$line.remove(); $ghost.remove(); document.body.classList.remove('is-tree-drag');
					if (drop) move(g.i, g.to, g.d);
					drawTree(); drawSave();
				}
				$tree.addEventListener('pointerdown', function (e) {
					var r = e.target.closest('.adm-tree__row');
					if (!r || e.button !== 0 || drag || e.target.closest('input,select,button,label') || (e.pointerType === 'touch' && !e.target.closest('.adm-handle'))) return;
					e.preventDefault();
					if ($tree.contains(document.activeElement)) document.activeElement.blur();
					document.body.style.userSelect = 'none';
					drag = { i: itemOf(r), id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false };
				});
				document.addEventListener('pointermove', function (e) {
					if (!drag || e.pointerId !== drag.id) return;
					drag.x = e.clientX; drag.y = e.clientY;
					if (!drag.on) { if (Math.abs(drag.x - drag.x0) + Math.abs(drag.y - drag.y0) < 5) return; start(); }
					place();
				});
				document.addEventListener('pointerup', function (e) { if (drag && e.pointerId === drag.id) stop(true); });
				document.addEventListener('pointercancel', function () { stop(false); });
				document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drag) stop(false); });
			})();

			function wrong() { // 이름과 개수가 맞지 않으면 그 칸을 보여 준다
				var bad = -1, msg = '', cnt = [0, 0, 0], dup = dups();
				tree.some(function (n, i) {
					var len = Array.from(n.name.trim()).length, max = n.d ? LIMIT.name : LIMIT.menu;
					cnt[n.d]++; if (n.d < 2) cnt[2] = 0; if (!n.d) cnt[1] = 0;
					msg = !len ? '이름을 넣어 주세요' : len > max ? o.lv[n.d] + '명은 ' + max + '자까지 넣을 수 있습니다' :
						cnt[n.d] > o.cnt[n.d] ? o.lv[n.d] + '는 ' + (n.d ? '한 카테고리에 ' : '') + o.cnt[n.d] + '개까지 넣을 수 있습니다' : i in dup ? '중복된 이름이 있습니다. 다른 이름을 입력해 주세요' : '';
					if (msg) bad = i;
					return !!msg;
				});
				if (bad < 0) return false;
				for (var p = parent(bad); p >= 0; p = parent(p)) tree[p].open = true;
				drawTree(); focusRow(bad); toast(msg);
				$('[data-i="' + bad + '"] [data-g="name"]', $tree).classList.add('is-err');
				return true;
			}
			return { set: function (list) { tree = list; cur = null; drawTree(); }, list: function () { return tree; }, wrong: wrong };
		}
		cates = boxes($('#gnbTree'), { max: 2, auto: true, lv: ['대카테고리', '중카테고리', '소카테고리'], cnt: [12, 10, 30], add: '#gnbAdd', fold: '#gnbFold', none: '카테고리가 없습니다.' });
		shops = boxes($('#gnbShop'), { max: 0, lv: ['쇼핑 메뉴'], cnt: [6], add: '#gnbShopAdd', none: '쇼핑 메뉴가 없습니다.' });
		$undo.addEventListener('click', function () { load(); toast('저장된 메뉴로 되돌렸습니다'); });
		$('#gnbForm').addEventListener('submit', function (e) {
			e.preventDefault();
			if ($save.disabled || cates.wrong() || shops.wrong()) return;
			var body = data(), sent = JSON.stringify(body);
			body.base = base; busy = true; drawSave();
			fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
				return r.json().catch(function () { return {}; }).then(function (d) {
					if (!r.ok || !d.gnb) throw new Error(d.error || '저장하지 못했습니다. 잠시 뒤 다시 해 주세요.');
					busy = false; base = d.gnb.v; saved = sent; // 저장하는 동안 더 입력한 내용은 그대로 둔다
					GNB.use(d.gnb); drawSave();
					toast('저장했습니다. 1~2분 뒤부터 모두에게 보입니다');
				});
			}).catch(function (err) {
				busy = false; drawSave();
				toast(err instanceof TypeError ? '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요' : err.message);
			});
		});
		GNB.onChange(function (o) { if (o.v !== base && !busy && !dirty()) load(); }); // 새 메뉴를 읽으면 다시 그린다. 입력하던 내용이 있으면 건드리지 않는다
		window.addEventListener('beforeunload', function (e) { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
		load();
	})();

	/* ----------------------------------------------------------------------
	   3. 사이트 설정 : 고르는 즉시 이 브라우저의 메인·장바구니에 적용된다 (common-claude/js/pv_point.js).
	      "모두에게 적용"을 누르면 서버(/server/api/site.js)가 common-claude/site.json 에 저장해 모든 방문자에게 보인다
	   ---------------------------------------------------------------------- */
	(function () {
		var PT = window.pvPoint, ST = window.pvSetting, SITE = window.pvSite;
		if (!PT || !ST || !SITE) return;
		var API = 'https://std-rwd-claude-edit.vercel.app/api/site'; // 암호를 묻지 않는다 (2026-12-23 디자이너 결정)
		var $save = $('#siteSave'), $undo = $('#siteUndo'), $state = $('#siteState'), busy = false;
		function pointId() {
			var id = null;
			try { id = localStorage.getItem('std-point'); } catch (e) {}
			return PT.list.some(function (x) { return x.id === id; }) ? id : PT.list[0].id;
		}
		function now() { return { point: pointId(), 'std-round': ST.get('std-round'), 'std-rectangle': ST.get('std-rectangle'), 'std-dim': ST.get('std-dim') !== false }; }
		function same(a, b) { return !!b && Object.keys(a).every(function (k) { return a[k] === b[k]; }); }
		function drawSave() {
			var n = now(), all = SITE.get(), eq = same(n, all), full = typeof n['std-round'] === 'boolean' && typeof n['std-rectangle'] === 'boolean';
			$state.textContent = busy ? '적용하는 중입니다.' : eq ? '지금 설정이 모든 방문자에게 적용되어 있습니다.' : !full ? '모서리와 상품 썸네일 비율을 골라 주세요.' : '아직 이 브라우저에서만 보입니다.';
			$save.disabled = busy || eq || !full;
			$undo.hidden = eq || !all;
			$undo.disabled = busy;
		}
		function radio(name, v, on, off) { // 고른 적 없으면 아무것도 선택하지 않는다 (화면마다 시안 기본값이 다름)
			$$('[name="' + name + '"]').forEach(function (r) { r.checked = v !== undefined && r.value === (v ? on : off); });
		}
		function draw() {
			var id = pointId(), c = PT.list.filter(function (x) { return x.id === id; })[0];
			radio('setRound', ST.get('std-round'), 'round', 'rect');
			radio('setRatio', ST.get('std-rectangle'), '34', '1');
			$('#setDim').checked = ST.get('std-dim') !== false; // 모든 화면의 기본값이 켬
			$$('#colorChips [data-color]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-color') === c.id)); });
			$('#colorName').textContent = '선택: ' + c.name + ' (' + c.color + ')';
			drawSave();
		}
		function done(name) { draw(); toast(name + ' 설정을 이 브라우저의 메인과 장바구니에 적용했습니다'); }
		$('#colorChips').innerHTML = PT.list.map(function (c) {
			return '<button type="button" style="background:' + c.color + '" data-color="' + c.id + '" aria-label="' + c.name + ' ' + c.color + '"></button>';
		}).join('');
		$('#colorChips').addEventListener('click', function (e) {
			var b = e.target.closest('[data-color]');
			if (!b) return;
			PT.set(b.getAttribute('data-color')); done('브랜드 컬러');
		});
		$$('[name="setRound"]').forEach(function (r) { r.addEventListener('change', function () { ST.set('std-round', r.value === 'round'); done('모서리'); }); });
		$$('[name="setRatio"]').forEach(function (r) { r.addEventListener('change', function () { ST.set('std-rectangle', r.value === '34'); done('상품 썸네일 비율'); }); });
		$('#setDim').addEventListener('change', function () { ST.set('std-dim', this.checked); done('썸네일 회색 막'); });
		$undo.addEventListener('click', function () { SITE.use(SITE.get()); toast('모두에게 보이는 설정으로 되돌렸습니다'); });
		$('#siteForm').addEventListener('submit', function (e) {
			e.preventDefault();
			if ($save.disabled) return;
			busy = true; drawSave();
			fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(now()) }).then(function (r) {
				return r.json().catch(function () { return {}; }).then(function (d) {
					if (!r.ok || !d.site) throw new Error(d.error || '적용하지 못했습니다. 잠시 뒤 다시 해 주세요.');
					busy = false;
					SITE.use(d.site);
					toast('모두에게 적용했습니다. 1~2분 뒤부터 보입니다');
				});
			}).catch(function (err) {
				busy = false; drawSave();
				toast(err instanceof TypeError ? '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요' : err.message);
			});
		});
		PT.onChange(draw); ST.onChange(draw); SITE.onChange(draw); // 다른 탭에서 바뀌면 따라 바뀐다
		draw();
	})();

	/* ----------------------------------------------------------------------
	   4. 페이지·링크 (임시) : pv_links.js 내용 그대로
	   ---------------------------------------------------------------------- */
	(function () {
		var L = window.pvLinks || { pages: {}, links: [], saved: [] };
		$('#pageList').innerHTML = Object.keys(L.pages).map(function (k) {
			var p = L.pages[k];
			return '<tr><td><strong>' + esc(p.name) + '</strong></td><td>' + (p.group ? '<span class="adm-lab">' + esc(p.group) + '</span>' : '') + '</td><td class="num">' + (p.path ? esc(p.path) : '-') + '</td><td class="adm-list__date">' + (p.path ? '만듦' : '만들기 전') + '</td></tr>';
		}).join('');
		var rows = (L.cate || []).map(function (k, i) { return ['상단 메뉴의 ' + ['대', '중', '소'][i] + '카테고리 (자동)', pageName(k)]; }).concat((L.links || []).map(function (l) { return [l.where || l.sel, pageName(l.page) || l.url || '-']; }))
			.concat((L.saved || []).map(function (l) { return [(l.where || l.sel) + ' (AI 수정 도구로 저장)', pageName(l.page) || l.url || '-']; }));
		$('#linkList').innerHTML = rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="is-right">' + esc(r[1]) + '</td></tr>'; }).join('');
	})();

	/* 되돌리기 : 데모 */
	document.addEventListener('click', function (e) {
		var act = e.target.getAttribute && e.target.getAttribute('data-act');
		if (act === 'demo') toast('데모 화면이라 되돌리지 않습니다');
	});

	renderCorners();
})();
