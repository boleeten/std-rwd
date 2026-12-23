/* ==========================================================================
   [신규] 관리자 UI 데모 (미리보기 전용 · 실서버에 올리지 않음)
   - 저장 기능 없음. 바꾼 내용은 이 화면에서만 보이고 새로고침하면 처음으로 돌아간다.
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

	var gnb = {
		gnbCate: ['대카테고리1', '대카테고리2', '대카테고리3', '대카테고리4', '대카테고리5', '대카테고리6', '대카테고리7', '대카테고리8'].map(function (n) { return { name: n, page: '', show: true }; }),
		gnbShop: [{ name: '기획전', page: '', show: true }, { name: '이벤트', page: '', show: true }, { name: 'SALE', page: '', show: true }]
	};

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
	function dirty() { $$('[data-act="save"]').forEach(function (b) { b.disabled = false; }); }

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
			return '<tr class="adm-row' + (c.show ? '' : ' is-off') + (c.sel ? ' is-sel' : '') + '" data-i="' + i + '"' + (hit(c) ? '' : ' hidden') + '>' +
				'<td><span class="adm-handle" aria-hidden="true" title="끌어서 순서 바꾸기"></span></td>' +
				'<td><label class="apop-chk"><input type="checkbox" data-sel="' + i + '"' + (c.sel ? ' checked' : '') + ' aria-label="' + esc(c.name) + ' 선택"><i aria-hidden="true"></i></label></td>' +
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
	// 도구줄 : 고른 개수, 전체선택 상태, 노출 개수
	function syncRows() {
		var vis = corners.filter(hit), sel = vis.filter(function (c) { return c.sel; }).length;
		var all = $('#rowAll');
		all.checked = sel > 0 && sel === vis.length;
		all.indeterminate = sel > 0 && sel < vis.length;
		$('#rowTool').hidden = !sel;
		$('#rowCnt').textContent = sel + '개 선택';
		$('#rowInfo').textContent = '코너 ' + corners.length + '개 중 ' + (word || typ ? vis.length + '개 보기' : corners.filter(function (c) { return c.show; }).length + '개 노출');
		$('#rowEmpty').hidden = vis.length > 0;
		$('#cnt-main').textContent = corners.length;
	}
	var cornerBox = $('#cornerList');
	cornerBox.addEventListener('change', function (e) {
		var i = e.target.getAttribute('data-show'), k = e.target.getAttribute('data-sel'), tr = e.target.closest('tr');
		if (k != null) {
			corners[k].sel = e.target.checked;
			tr.classList.toggle('is-sel', e.target.checked);
			syncRows();
		}
		if (i == null) return;
		corners[i].show = e.target.checked;
		tr.classList.toggle('is-off', !e.target.checked);
		$('.adm-row__show em', tr).textContent = e.target.checked ? '노출' : '숨김';
		syncRows();
		dirty();
	});
	cornerBox.addEventListener('click', function (e) {
		var b = e.target.closest('[data-open]');
		if (b) { openPop(+b.getAttribute('data-open'), +b.getAttribute('data-tab'), b.tabIndex < 0 ? $('.adm-row__open', b.closest('tr')) : b); return; }
		// 메일처럼 줄의 빈 곳을 눌러도 열린다
		var tr = e.target.closest('tr');
		if (tr && !e.target.closest('label, input, .adm-handle, .adm-row__tabs')) openPop(+tr.getAttribute('data-i'), 0, $('.adm-row__open', tr));
	});
	sortable(cornerBox, 'tr', '.adm-handle', function (order) { reorder(corners, order); renderCorners(); dirty(); });

	$('#rowAll').addEventListener('change', function () {
		var on = this.checked;
		corners.filter(hit).forEach(function (c) { c.sel = on; });
		renderCorners();
	});
	$('#rowTool').addEventListener('click', function (e) {
		var v = e.target.getAttribute('data-bulk');
		if (!v) return;
		var list = corners.filter(function (c) { return hit(c) && c.sel; });
		list.forEach(function (c) { c.show = v === 'on'; c.sel = false; });
		renderCorners(); dirty();
		$('#rowAll').focus();
		toast('코너 ' + list.length + '개를 ' + (v === 'on' ? '노출로' : '숨김으로') + ' 바꿨습니다 (저장 전)');
	});

	/* 검색 : 코너 이름, 종류, 탭 이름. 걸러 보는 동안은 순서를 바꿀 수 없다 */
	function filter(w, t) {
		word = w; typ = t;
		cornerBox.classList.toggle('is-search', !!(word || typ));
		corners.forEach(function (c) { if (!hit(c)) c.sel = false; });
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
			dirty();
			toast(name + ' 내용을 바꿨습니다 (저장 전)');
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
	   2. GNB 메뉴 관리 (임시)
	   ---------------------------------------------------------------------- */
	function pageOptions(sel) {
		return '<option value="">연결 안 함</option>' + Object.keys(PAGES).map(function (k) {
			return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + (PAGES[k].path ? '' : ' disabled') + '>' + esc(PAGES[k].name) + (PAGES[k].path ? '' : ' (만들기 전)') + '</option>';
		}).join('');
	}
	function renderGnb(id) {
		$('#cnt-gnb').textContent = gnb.gnbCate.length + gnb.gnbShop.length;
		$('#' + id).innerHTML = gnb[id].map(function (m, i) {
			return '<li data-i="' + i + '"' + (m.show ? '' : ' class="is-off"') + '>' +
				'<span class="adm-handle" aria-hidden="true" title="끌어서 순서 바꾸기"></span>' +
				'<input type="text" class="apop-inp" data-g="name" value="' + esc(m.name) + '" aria-label="메뉴 이름">' +
				'<select class="apop-sel is-val" data-g="page" aria-label="연결 페이지">' + pageOptions(m.page) + '</select>' +
				'<label class="apop-opt__lab">노출 <span class="apop-tg"><input type="checkbox" data-g="show"' + (m.show ? ' checked' : '') + '></span></label>' +
				'<button type="button" class="apop-del" data-g="del" aria-label="' + esc(m.name) + ' 삭제"></button>' +
			'</li>';
		}).join('');
	}
	['gnbCate', 'gnbShop'].forEach(function (id) {
		var box = $('#' + id);
		renderGnb(id);
		box.addEventListener('input', function (e) { if (e.target.getAttribute('data-g') === 'name') { gnb[id][itemOf(e.target)].name = e.target.value; dirty(); } });
		box.addEventListener('change', function (e) {
			var g = e.target.getAttribute('data-g'), m = gnb[id][itemOf(e.target)];
			if (g === 'page') m.page = e.target.value;
			if (g === 'show') { m.show = e.target.checked; e.target.closest('li').classList.toggle('is-off', !m.show); }
			dirty();
		});
		box.addEventListener('click', function (e) { if (e.target.getAttribute('data-g') === 'del') { gnb[id].splice(itemOf(e.target), 1); renderGnb(id); dirty(); } });
		sortable(box, 'li', '.adm-handle', function (order) { reorder(gnb[id], order); renderGnb(id); dirty(); });
	});
	$$('[data-add]').forEach(function (b) {
		b.addEventListener('click', function () {
			var id = b.getAttribute('data-add');
			gnb[id].push({ name: '새 메뉴', page: '', show: true });
			renderGnb(id); dirty();
			var inp = $('#' + id + ' li:last-child .apop-inp'); inp.focus(); inp.select();
		});
	});

	/* ----------------------------------------------------------------------
	   3. 사이트 설정 (임시) : 화면에서만 바뀐다. 메인의 실제 설정은 건드리지 않는다
	   ---------------------------------------------------------------------- */
	var COLORS = (window.pvPoint && window.pvPoint.list) || [];
	var curColor = (function () { try { return localStorage.getItem('std-point') || 'p-color_0'; } catch (e) { return 'p-color_0'; } })();
	function renderChips() {
		$('#colorChips').innerHTML = COLORS.map(function (c) {
			return '<button type="button" style="background:' + c.color + '" data-color="' + c.id + '" aria-pressed="' + (c.id === curColor) + '" aria-label="' + c.name + ' ' + c.color + '"></button>';
		}).join('');
		var c = COLORS.filter(function (x) { return x.id === curColor; })[0];
		$('#colorName').textContent = c ? '선택: ' + c.name + ' (' + c.color + ')' : '';
	}
	renderChips();
	$('#colorChips').addEventListener('click', function (e) {
		var b = e.target.closest('[data-color]');
		if (!b) return;
		curColor = b.getAttribute('data-color'); renderChips(); dirty();
		$('[data-color="' + curColor + '"]').focus();
	});
	$$('.adm-set input').forEach(function (inp) { inp.addEventListener('change', dirty); });

	/* ----------------------------------------------------------------------
	   4. 페이지·링크 (임시) : pv_links.js 내용 그대로
	   ---------------------------------------------------------------------- */
	(function () {
		var L = window.pvLinks || { pages: {}, links: [], saved: [] };
		$('#pageList').innerHTML = Object.keys(L.pages).map(function (k) {
			var p = L.pages[k];
			return '<tr><td><strong>' + esc(p.name) + '</strong></td><td>' + (p.group ? '<span class="adm-lab">' + esc(p.group) + '</span>' : '') + '</td><td class="num">' + (p.path ? esc(p.path) : '-') + '</td><td class="adm-list__date">' + (p.path ? '만듦' : '만들기 전') + '</td></tr>';
		}).join('');
		var rows = (L.links || []).map(function (l) { return [l.where || l.sel, pageName(l.page) || l.url || '-']; })
			.concat((L.saved || []).map(function (l) { return [(l.where || l.sel) + ' (AI 수정 도구로 저장)', pageName(l.page) || l.url || '-']; }));
		$('#linkList').innerHTML = rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="is-right">' + esc(r[1]) + '</td></tr>'; }).join('');
	})();

	/* 저장 / 되돌리기 : 데모 */
	document.addEventListener('click', function (e) {
		var act = e.target.getAttribute && e.target.getAttribute('data-act');
		if (act === 'save') toast('데모 화면이라 저장되지 않습니다');
		if (act === 'demo') toast('데모 화면이라 되돌리지 않습니다');
	});

	renderCorners();
})();
