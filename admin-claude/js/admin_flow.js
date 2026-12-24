/* ==========================================================================
   [신규] 관리자 > 페이지·링크 (미리보기 전용 · 실서버에 올리지 않음)
   - 목록 보기 : 페이지 목록(pv_links.js)과 버튼별 연결
   - 연결도 보기 : 페이지를 박스로, 링크를 선으로 보고 고친다. "저장"을 누르면 서버(/server/api/flow.js)가
     common-claude/flow.json 에 저장하고, 메인과 장바구니의 로고·모바일 홈 버튼, 메인의 배너가 그 파일을 따른다 (common-claude/js/pv_flow.js)
   설계 : docs/page-link-editor.md
   ========================================================================== */
(function () {
	'use strict';
	var API = 'https://std-rwd-claude-edit.vercel.app/api/flow'; // 암호를 묻지 않는다 (GNB 메뉴 저장과 같은 방식)
	var L = window.pvLinks, FLOW = window.pvFlow;
	if (!L || !FLOW) return;
	var PAGES = L.pages;
	function toast(m) { // 은(는), 을(를), (으)로 를 앞 글자의 받침에 맞춘다
		window.admToast(m.replace(/(.)(은\(는\)|을\(를\)|\(으\)로)/g, function (all, c, j) {
			var n = c.charCodeAt(0) - 44032, b = /\d/.test(c) ? [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][c] : n >= 0 && n < 11172 ? n % 28 : 0; // b : 받침 번호 (0 없음, 8 ㄹ)
			return c + (j === '(으)로' ? (b && b !== 8 ? '으로' : '로') : j.charAt(b ? 0 : 2));
		}));
	}
	function $(s, p) { return (p || document).querySelector(s); }
	function $$(s, p) { return [].slice.call((p || document).querySelectorAll(s)); }
	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function clone(o) { return JSON.parse(JSON.stringify(o)); }

	/* ----------------------------------------------------------------------
	   1. 페이지 유형 : 유형마다 버튼(slots)과 갈 수 있는 유형이 정해져 있다
	      slots : [이름, 화면에 보일 말, 갈 수 있는 유형], selfs : 페이지를 옮기지 않는 동작, param : 넘겨받는 값, lay : 플로우마다 레이아웃을 고름
	   ---------------------------------------------------------------------- */
	var PD = ['product', '상품 클릭', 'pdp'];
	var T = {
		gnb: { label: '공통 영역', lane: 0, slots: [['logo', '로고', 'main'], ['cat', '카테고리 메뉴', 'cate1'], ['store', '특화매장 메뉴', 'store'], ['event', '기획전 메뉴', 'plan'], ['search', '검색창', 'search'], ['cart', '장바구니 아이콘', 'cart'], ['login', '로그인 아이콘', 'login'], ['my', '마이 아이콘', 'mypage'], ['mhome', '모바일 홈 버튼', 'main']], selfs: [], note: '중·소카테고리 메뉴도 단계에 맞춰 자동 연결' },
		main: { label: '메인', lane: 0, slots: [PD], selfs: [] },
		cate1: { label: '대카테고리', lane: 1, no: '01', param: '카테고리ID', sample: '여성', slots: [['sub', '중카테고리 클릭', 'cate2'], PD], selfs: ['카테고리 필터'] },
		cate2: { label: '중카테고리', lane: 1, no: '02', param: '카테고리ID', sample: '의류', slots: [['sub', '소카테고리 클릭', 'cate3'], PD], selfs: ['카테고리 필터'] },
		cate3: { label: '소카테고리', lane: 1, no: '03', param: '카테고리ID', sample: '아우터', slots: [PD], selfs: ['카테고리 필터'] },
		search: { label: '검색결과', lane: 1, no: '08', param: '검색어', sample: '"패딩"', slots: [PD], selfs: ['카테고리 필터'] },
		store: { label: '특화매장', lane: 2, no: '04', param: '매장ID', sample: '베스트', slots: [PD], selfs: ['대카테고리 탭'] },
		plan: { label: '기획전 인덱스', lane: 2, no: '06', slots: [['event', '기획전 클릭', 'planstore']], selfs: [] },
		planstore: { label: '기획전매장', lane: 2, no: '07', param: '기획전ID', sample: '기획전 2412', slots: [PD], selfs: [] },
		brand: { label: '브랜드메인', lane: 2, no: '09', param: '브랜드ID', sample: '브랜드', slots: [PD], selfs: ['브랜드 카테고리 2단계'], note: '브랜드마다 블록 UI만 바꿈' },
		pdp: { label: '상품상세', lane: 3, no: '00', param: '상품ID', sample: '상품ID 10234', lay: true, slots: [['cart', '장바구니 담기', 'cart'], ['buy', '바로구매', 'order'], ['brand', '브랜드명', 'brand']], selfs: ['옵션 선택', '추천상품 → 다른 상품'] },
		cart: { label: '장바구니', lane: 4, no: '10', lay: true, slots: [['order', '주문하기', 'order'], PD], selfs: ['수량 변경'] },
		order: { label: '주문서', lane: 5, no: '11', lay: true, slots: [['done', '결제 완료', 'mypage']], selfs: [] },
		mypage: { label: '마이페이지', lane: 6, no: '12', lay: true, slots: [['product', '주문 상품 클릭', 'pdp']], selfs: [] },
		login: { label: '로그인', lane: 6, no: '13', lay: true, slots: [], selfs: ['로그인 후 이전 페이지로 복귀'] },
		signup: { label: '회원가입', lane: 7, slots: [], selfs: [] },
		withdraw: { label: '회원탈퇴', lane: 7, slots: [], selfs: [] },
		cs: { label: '고객센터', lane: 7, slots: [], selfs: [] }
	};
	var ADDED = ['signup', 'withdraw', 'cs']; // 나중에 생긴 박스 : 예전에 저장한 연결에 없으면 불러올 때 넣는다
	var MY = Object.keys(PAGES).filter(function (k) { return PAGES[k].sub; }).map(function (k) { return PAGES[k]; }); // 마이페이지 안의 페이지 (pv_links.js)
	var LAYT = Object.keys(T).filter(function (t) { return T[t].lay; });
	var LANES = ['공통 · 메인', '카테고리 · 검색', '매장 · 기획전 · 브랜드', '상품상세', '장바구니', '주문서', '마이페이지 · 로그인', '회원 · 고객센터'];
	var PDP_LAY = { A: 'A · 오른쪽 단이 페이지 끝까지 따라옴', B: 'B · 오른쪽 단이 상단 영역에서 멈춤' };
	var LOCK = '<svg class="adf-lock" viewBox="0 0 10 10" aria-hidden="true"><rect x="1.5" y="4.5" width="7" height="5" rx="1" fill="currentColor"/><path d="M3 4.5V3a2 2 0 0 1 4 0v1.5"/></svg>';
	var NW = 240, WW = 2430;
	function laneX(i) { return 20 + i * 300; }

	/* ----------------------------------------------------------------------
	   2. 데이터 : S 는 고치는 중인 연결, saved 는 저장된 내용(바뀐 것이 있는지 비교)
	   ---------------------------------------------------------------------- */
	var S = null, base = 0, saved = '', busy = false, undo = [];
	var cur = '', sel = null, zoom = 0, H = 760, myOpen = {}; // cur : 보고 있는 플로우, sel : 고른 박스('#issues' 는 검증 결과), myOpen : 마이페이지 박스에서 펼친 묶음 { 묶음 이름: true }, 처음에는 모두 접힘
	function json() { return JSON.stringify(S); }
	function dirty() { return !!S && json() !== saved; }
	function byId(id) { return S.nodes.filter(function (n) { return n.id === id; })[0]; }
	function ofType(t) { return S.nodes.filter(function (n) { return n.type === t; }); }
	function flow() { return S.flows.filter(function (f) { return f.id === cur; })[0] || S.flows[0]; }
	function lives(entry) { return S.flows.filter(function (f) { return f.status === 'live' && f.entry === entry; }); }
	function built(n) { return n.id === 'gnb' || !!(PAGES[n.id] && PAGES[n.id].path); } // 파일이 있으면 만든 페이지
	function own(n) { return n.type === 'main' && !PAGES[n.id]; } // 여기서 추가한 메인 : 이름을 바꾸고 지울 수 있다
	function tagOf(n) { return T[n.type].no ? '템플릿' + T[n.type].no : n.type === 'gnb' ? '공통' : '단일 페이지' + (n.type === 'main' ? ' · 메인' : ''); }
	function mySubs(row) { // 마이페이지 안의 페이지를 왼쪽 메뉴의 묶음대로
		return MY.map(function (p, i) { return (!i || MY[i - 1].sub !== p.sub ? '<b>' + esc(p.sub) + '</b>' : '') + row(p); }).join('');
	}
	function layDesc(t, k) { return t === 'pdp' && PDP_LAY[k] ? PDP_LAY[k] : '레이아웃 ' + k + ' · 블록 UI 구성만 다름'; }
	function layTodo(t, k) { return !!(PAGES[t] && PAGES[t].path) && !(PAGES[t].lays || {})[k]; } // 페이지는 만들었는데 이 레이아웃의 화면은 아직 없음
	function layShown(t) { return Object.keys(PAGES[t].lays || {})[0] || ''; } // 만들기 전 레이아웃을 골랐을 때 대신 보이는 레이아웃
	function storeUrl(s) { return '/store/' + s.slug; }
	function newId(p) { return p + Date.now().toString(36); }
	function stamp() { var d = new Date(); function p(n) { return ('0' + n).slice(-2); } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }

	// 버튼이 가는 박스. 갈 수 있는 페이지가 하나뿐이면 자동(auto), 여러 개면 플로우에서 고른 것. 없으면 null
	function resolve(n, slot, f) {
		var c = ofType(slot[2]), id = f.links[n.id + '.' + slot[0]];
		if (c.length === 1) return { id: c[0].id, auto: true };
		return id && byId(id) ? { id: id, auto: false } : null;
	}
	function reach(f) { // 시작 메인과 GNB 에서 따라갈 수 있는 박스 { id: true }
		var r = {}, q = [f.entry, 'gnb'];
		while (q.length) {
			var id = q.pop(), n = byId(id);
			if (!n || r[id]) continue;
			r[id] = true;
			T[n.type].slots.forEach(function (s) { var x = resolve(n, s, f); if (x) q.push(x.id); });
			S.free.forEach(function (l) { if (l.from === id && l.to) q.push(l.to); });
		}
		return r;
	}
	function issues(f) { // 검증 결과 { id, err(오류면 true), t, s }
		var r = reach(f), out = [];
		LAYT.forEach(function (t) { if (S.layouts[t].indexOf(f.lay[t]) < 0) out.push({ id: t, err: true, t: T[t].label + ' 레이아웃이 선택되지 않음', s: '플로우 설정에서 레이아웃을 고르세요' }); });
		if (!byId(f.entry)) out.push({ err: true, t: '시작 메인이 없습니다', s: '플로우 설정에서 시작 메인을 고르세요' });
		S.nodes.forEach(function (n) {
			if (!r[n.id]) return;
			T[n.type].slots.forEach(function (s) { if (!resolve(n, s, f)) out.push({ id: n.id, err: true, t: n.name + ' · ' + s[1] + ' 연결 없음', s: '갈 수 있는 유형: ' + T[s[2]].label }); });
			S.free.forEach(function (l) { if (l.from === n.id && !byId(l.to)) out.push({ id: n.id, err: true, t: n.name + ' · 자유 링크가 끊김', s: l.label }); });
		});
		if (f.status === 'live') {
			var sum = lives(f.entry).reduce(function (a, x) { return a + x.ratio; }, 0);
			if (sum !== 100) out.push({ err: true, t: '방문자 비율 합계가 ' + sum + '%', s: '시작 메인이 같은 운영 중 플로우의 합계를 100%로 맞추세요' });
		}
		var priv = S.free.filter(function (l) { return l.to === 'store' && r[l.from] && S.stores.some(function (x) { return x.name === l.param && !x.pub; }); });
		if (priv.length) out.push({ id: 'store', t: '비공개 매장으로 가는 링크 ' + priv.length + '개', s: priv.map(function (l) { return l.label; }).join(', ') });
		LAYT.forEach(function (t) { if (r[t] && S.layouts[t].indexOf(f.lay[t]) > -1 && layTodo(t, f.lay[t])) out.push({ id: t, t: T[t].label + ' 레이아웃 ' + f.lay[t] + ' · 만들기 전', s: '화면을 만들 때까지 레이아웃 ' + layShown(t) + ' 화면이 보입니다' }); });
		var todo = S.nodes.filter(function (n) { return r[n.id] && !built(n); });
		if (todo.length) out.push({ t: '만들기 전 페이지로 가는 링크가 있음 · ' + todo.length + '개', s: todo.map(function (n) { return n.name; }).join(', ') });
		var un = S.nodes.filter(function (n) { return !r[n.id] && n.type === 'main'; });
		if (un.length) out.push({ t: '이 플로우에서 쓰이지 않는 메인 ' + un.length + '개', s: un.map(function (n) { return n.name; }).join(', ') });
		return out;
	}
	function errors(f) { return issues(f).filter(function (i) { return i.err; }); }
	function share(entry) { // 시작 메인이 같은 운영 중 플로우의 비율이 100% 가 아니면 똑같이 나눈다
		var l = lives(entry), r = Math.floor(100 / l.length);
		if (l.reduce(function (a, f) { return a + f.ratio; }, 0) === 100 && l.every(function (f) { return f.ratio > 0; })) return;
		l.forEach(function (f, i) { f.ratio = i ? r : 100 - r * (l.length - 1); });
	}
	function mut(fn, touch) { // 고치기 : 실행 취소에 넣고 다시 그린다. touch 가 false 면 플로우의 수정 시각을 바꾸지 않는다
		undo.push(json());
		if (undo.length > 60) undo.shift();
		fn();
		if (touch !== false) flow().updated = stamp();
		render();
	}

	/* ----------------------------------------------------------------------
	   2-1. 자유 링크 : 메인의 배너 목록, 문구에 맞는 페이지 추천
	   ---------------------------------------------------------------------- */
	var SP = {}; // { 메인: 배너 목록 }. 메인 박스를 처음 고를 때 그 메인의 파일을 읽는다. 못 읽으면 false
	function picky(n) { return n.type === 'main' && built(n); } // 배너를 고를 수 있는 박스
	function loadSpots(n) {
		if (!picky(n) || n.id in SP) return;
		SP[n.id] = null;
		var u = L.url(PAGES[n.id].path);
		fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
			SP[n.id] = FLOW.spots(new DOMParser().parseFromString(t, 'text/html')).map(function (s) { return { sel: s.sel, corner: s.corner, text: s.text, img: s.img && new URL(s.img, u).href }; });
		}).catch(function () { SP[n.id] = false; }).then(function () { if (sel === n.id) drawSide(); });
	}
	function linkAt(id, s) { // 이 배너에 이미 건 자유 링크
		return S.free.filter(function (l) { return l.sel && l.from === id && FLOW.spotOf(SP[id], l) === s; })[0];
	}
	function toName(l) { return byId(l.to) ? byId(l.to).name + (l.param ? ' · ' + l.param : '') : '끊긴 링크'; }
	function freeState(l) { // 자유 링크 한 줄 아래에 보일 상태
		if (!l.sel) return '기록만 (화면의 배너를 고르지 않음)';
		if (SP[l.from] && !FLOW.spotOf(SP[l.from], l)) return '화면에서 이 배너를 찾지 못했습니다. 삭제하고 다시 골라 주세요';
		return FLOW.target(l) ? '누르면 이동' : byId(l.to) ? '페이지를 만들면 이동' : '';
	}
	function spotField(n) { // 누르는 곳 : 코너별 배너 목록
		if (!picky(n)) return '';
		var l = SP[n.id];
		if (!l) return '<p class="adf-note">' + (l === false ? '배너 목록을 읽지 못했습니다. 새로고침해 주세요.' : '배너 목록을 읽는 중입니다.') + '</p>';
		var h = '', corner = '', no = 0;
		l.forEach(function (s, i) {
			var mod = s.sel.split(' > ')[0], has = linkAt(n.id, s);
			if (mod !== corner) { h += (corner ? '</optgroup>' : '') + '<optgroup label="' + esc(s.corner) + '">'; corner = mod; no = 0; }
			h += opt(i, ++no + '. ' + s.text + (has ? ' → ' + toName(has) : ''));
		});
		return '<label for="frSpot">누르는 곳</label><select class="apop-sel" id="frSpot">' + opt('', '배너나 버튼을 골라 주세요') + h + '</optgroup>' + opt('none', '목록에 없음 (기록만 남기기)') + '</select><div id="frImg"></div>';
	}
	/* 추천 : 문구에 페이지 이름이나 아래 비슷한 말이 들어 있으면 점수를 준다 */
	var SAME = {
		cart: '장바구니', order: '주문서 결제', login: '로그인', search: '검색', brand: '브랜드', signup: '회원가입 신규회원 가입 첫구매', withdraw: '회원탈퇴 탈퇴', cs: '고객센터 공지사항 자주묻는질문 FAQ',
		plan: '기획전 프로모션 특가 할인 시즌오프 OFF 모음', planstore: '기획전', mypage: '마이페이지',
		best: '베스트 인기 랭킹', 'new': '신상품 신상 NEW',
		myorder: '주문조회 배송조회 주문내역 배송', mypay: '추가결제', myproof: '증빙서류 영수증 세금계산서', mycoupon: '쿠폰', mypoint: '포인트', mydcpoint: '할인포인트', mydeposit: '예치금', mylike: '좋아요 찜 위시리스트',
		myrestock: '재입고', myreview: '후기 리뷰', myqna: '상품문의 Q&A', myinquiry: '1:1문의', myevent: '이벤트 당첨', myinfo: '회원정보 비밀번호'
	};
	function flat(s) { return String(s || '').toLowerCase().replace(/[\s·/,.!?'"\[\]()_-]/g, ''); }
	function goals() { // 추천할 수 있는 곳 { to: 연결할 곳의 값, v: 값, name, key: 비슷한 말을 찾을 이름 }
		var out = [], g = window.pvGnb && window.pvGnb.get();
		S.nodes.forEach(function (n) {
			if (/^(gnb|cate\d)$/.test(n.type)) return;
			if (n.type === 'store') S.stores.forEach(function (s) { out.push({ to: 'store|' + s.name, name: '특화매장 · ' + s.name, word: s.name, key: s.id }); });
			else if (!T[n.type].param) out.push({ to: n.id + '|', name: n.name, word: n.name, key: n.id });
		});
		Object.keys(PAGES).forEach(function (k) { if (PAGES[k].sub) out.push({ to: 'mypage|' + PAGES[k].name, name: '마이페이지 · ' + PAGES[k].name, word: PAGES[k].name, key: k }); });
		function cate(m, d, up) { out.push({ to: 'cate' + d + '|', v: m.name, name: ['대', '중', '소'][d - 1] + '카테고리 · ' + up + m.name, word: m.name }); (m.sub || m.items || []).forEach(function (x) { cate(x, d + 1, up + m.name + ' › '); }); }
		if (g) g.cate.forEach(function (m) { cate(m, 1, ''); });
		return out;
	}
	function guess(text) { // 점수가 높은 순서로 4개
		var t = flat(text);
		if (t.length < 2) return [];
		return goals().map(function (o, i) {
			var w = flat(o.word), p = 0;
			if (w && t === w) p = 100;
			else if (w.length > 1 && t.indexOf(w) > -1) p = 20 + w.length;
			else if (w.indexOf(t) > -1) p = 15 + t.length;
			(SAME[o.key] || '').split(' ').forEach(function (s) { s = flat(s); if (s && t.indexOf(s) > -1) p = Math.max(p, 10 + s.length); else if (s.indexOf(t) > -1) p = Math.max(p, 8 + t.length); });
			return { o: o, p: p, i: i };
		}).filter(function (x) { return x.p; }).sort(function (a, b) { return b.p - a.p || a.i - b.i; }).slice(0, 4).map(function (x) { return x.o; });
	}
	function drawGuess() {
		var t = val('frLabel'), l = guess(t);
		$('#frGuess').innerHTML = l.length ? '<b>추천</b>' + l.map(function (o) { return chip(o.name, 'useGuess', 'data-to="' + esc(o.to) + '" data-v="' + esc(o.v || '') + '"'); }).join('') : flat(t).length > 1 ? '비슷한 페이지가 없습니다. 아래에서 골라 주세요.' : '';
	}

	/* ----------------------------------------------------------------------
	   3. 목록 보기
	   ---------------------------------------------------------------------- */
	function drawList() {
		var more = S ? S.nodes.filter(own).map(function (n) { return { name: n.name, group: '전시', path: '' }; }) : [];
		$('#pageList').innerHTML = Object.keys(PAGES).map(function (k) { return PAGES[k]; }).concat(more).map(function (p) {
			return '<tr><td><strong>' + esc(p.name) + '</strong></td><td>' + (p.group ? '<span class="adm-lab">' + esc(p.group + (p.sub ? ' · ' + p.sub : '')) + '</span>' : '') + '</td><td class="num">' + (p.path ? esc(p.path) : '-') + '</td><td class="adm-list__date">' + (p.path ? '만듦' : '만들기 전') + '</td></tr>';
		}).join('');
		function nm(id) { var n = S && byId(id); return PAGES[id] ? PAGES[id].name : n ? n.name : '-'; }
		var rows = [];
		(S ? S.flows : []).forEach(function (f) {
			if (f.status !== 'live') return;
			rows.push(['로고 · ' + f.name, nm(f.links['gnb.logo'])], ['모바일 홈 버튼 · ' + f.name, nm(f.links['gnb.mhome'])]);
		});
		L.cate.forEach(function (k, i) { rows.push(['상단 메뉴의 ' + ['대', '중', '소'][i] + '카테고리 (자동)', nm(k)]); });
		L.links.forEach(function (l) { if (!S || !l.slot) rows.push([l.where, nm(l.page)]); });
		L.saved.forEach(function (l) { rows.push([(l.where || l.sel) + ' (AI 수정 도구로 저장)', l.url || nm(l.page)]); });
		(S ? S.free : []).forEach(function (l) { rows.push([nm(l.from) + ' · ' + l.label + ' (자유 링크)', nm(l.to) + (l.param ? ' · ' + l.param : '')]); });
		$('#linkList').innerHTML = rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="is-right">' + esc(r[1]) + '</td></tr>'; }).join('');
	}

	/* ----------------------------------------------------------------------
	   4. 연결도 : 박스와 선
	   ---------------------------------------------------------------------- */
	var $view = $('.adm-view[data-view="links"]'), $map = $('#flowMap'), $cv = $('#flowCv'), $world = $('#flowWorld'), $nodes = $('#flowNodes'), $edges = $('#flowEdges'), $tmp = $('#flowTmp'), $side = $('#flowSide'), $dlg = $('#flowDlg');
	function shown() { return $cv.clientWidth > 0; }
	function elOf(id) { return $('[data-id="' + id + '"]', $nodes); }
	function layMini(k) {
		var side = '<i>상품정보</i><i class="is-c">쿠폰</i><i class="is-p">프로모션</i><i class="is-b">블록 B</i>';
		return '<div class="adf-lay"><div><i class="is-g">갤러리</i><i class="is-y">블록 Y</i>' + (k === 'A' ? '<i>추천·탭·상세·고시</i></div><div>' + side + '<i>옵션·구매 ↓ 끝까지</i></div>' : '</div><div>' + side + '<i>옵션·구매</i></div><i class="is-full">추천·탭·상세·고시 (전체 폭)</i>') + '</div>';
	}
	function storeTags() { return S.stores.map(function (s) { return '<span class="' + (s.base ? 'is-on' : s.pub ? '' : 'is-priv') + '" title="' + esc(s.sid + ' · ' + storeUrl(s)) + '">' + esc(s.name) + (s.pub ? '' : ' · 비공개') + '</span>'; }).join(''); }
	function nodeHTML(n, f, r, bad) {
		var d = T[n.type], fl = S.free.filter(function (l) { return l.from === n.id; });
		var cls = 'adf-node' + (d.no ? ' is-tpl' : '') + (built(n) ? '' : ' is-todo') + (r[n.id] ? '' : ' is-dim') + (bad[n.id] ? ' is-err' : '') + (sel === n.id ? ' is-sel' : '');
		var h = '<div class="' + cls + '" data-id="' + n.id + '" style="left:' + (n.x || 0) + 'px;top:' + (n.y || 0) + 'px"><div class="adf-node__hd">' + (n.type === 'gnb' ? '' : '<i class="adf-in"></i>') +
			'<span class="adf-node__tag">' + tagOf(n) + (built(n) ? '' : ' · 만들기 전') + '</span><button type="button" class="adf-node__name">' + esc(n.name) + '</button>' +
			(d.param ? '<span class="adf-node__val">{' + d.param + '}</span>' : '') + (f.entry === n.id ? '<span class="adf-node__start">시작</span>' : '') + '</div>';
		if (d.slots.length) h += '<ul class="adf-slots">' + d.slots.map(function (s) {
			var x = resolve(n, s, f);
			return '<li class="' + (x ? x.auto ? 'is-auto' : 'is-pick' : 'is-miss') + '"><span>' + s[1] + '</span><em>' + (x && x.auto ? LOCK : '') + '→ ' + esc(x ? byId(x.id).name : '연결 필요') + '</em><i class="adf-port" data-port="' + s[0] + '" title="' + (x && x.auto ? '규칙으로 고정된 연결' : '끌어서 ' + T[s[2]].label + '에 연결') + '"></i></li>';
		}).join('') + '</ul>';
		if (d.selfs.length || d.note) h += '<div class="adf-tags">' + d.selfs.map(function (s) { return '<span class="is-self">↻ ' + s + '</span>'; }).join('') + (d.note ? '<span class="is-self">' + d.note + '</span>' : '') + '</div>';
		if (n.type === 'store') h += '<div class="adf-tags">' + storeTags() + '</div>';
		if (n.type === 'mypage') h += '<div class="adf-subs">' + MY.map(function (p) { return p.sub; }).filter(function (g, i, a) { return a.indexOf(g) === i; }).map(function (g) {
			var l = MY.filter(function (p) { return p.sub === g; }), on = !!myOpen[g];
			return '<button type="button" data-act="mySub" data-k="' + esc(g) + '" aria-expanded="' + on + '">' + esc(g) + '<span>' + l.length + '</span></button>' +
				(on ? '<div>' + l.map(function (p) { return '<span class="' + (p.path ? '' : 'is-todo') + '">' + esc(p.name) + '</span>'; }).join('') + '</div>' : '');
		}).join('') + '</div>';
		if (d.lay) h += '<div class="adf-mini">' + esc(f.name + ' · ' + layDesc(n.type, f.lay[n.type])) + (n.type === 'pdp' ? layMini(f.lay.pdp) : '') + '</div><div class="adf-tags">' + S.layouts[n.type].map(function (k) { var td = layTodo(n.type, k); return '<span class="' + (k === f.lay[n.type] ? 'is-on' : td ? 'is-priv' : '') + '">레이아웃 ' + esc(k) + (td ? ' · 만들기 전' : '') + '</span>'; }).join('') + '</div>';
		if (fl.length) h += '<ul class="adf-slots adf-slots--free">' + fl.map(function (l) {
			var t = byId(l.to) ? byId(l.to).name + (l.param ? ' · ' + l.param : '') : '끊김';
			return '<li class="' + (!byId(l.to) ? 'is-broken' : '') + '">' + esc(l.label + ' → ' + t) + '<i class="adf-port" data-free="' + l.id + '"></i>' + '</li>';
		}).join('') + '</ul>';
		return h + '</div>';
	}
	function stack(all) { // 세로 줄마다 위에서부터 놓는다. all 이 아니면 자리가 없는 박스만
		var ys = {};
		S.nodes.forEach(function (n) {
			var l = T[n.type].lane, h = elOf(n.id).offsetHeight;
			if (all || n.y == null) { n.x = laneX(l) + 16; n.y = ys[l] || 48; }
			ys[l] = Math.max(ys[l] || 0, n.y + h + 30);
		});
	}
	function spread() { // 박스가 길어져 겹치면 아래 박스를 내린다
		var ord = S.nodes.slice().sort(function (a, b) { return a.y - b.y; });
		ord.forEach(function (b, i) {
			ord.slice(0, i).forEach(function (a) {
				var ah = elOf(a.id).offsetHeight;
				if (Math.abs(a.x - b.x) < NW && b.y < a.y + ah + 16 && b.y + elOf(b.id).offsetHeight > a.y) b.y = a.y + ah + 30;
			});
		});
	}
	function drawCanvas() {
		if (!shown()) return; // 숨은 동안은 높이를 잴 수 없다. 보일 때 다시 그린다(ResizeObserver)
		if (!zoom) zoom = 1; // 처음에는 글씨가 잘 보이게 100% (전체는 '맞춤')
		var f = flow(), r = reach(f), bad = {}, clean = !dirty();
		errors(f).forEach(function (i) { if (i.id) bad[i.id] = true; });
		$nodes.innerHTML = S.nodes.map(function (n) { return nodeHTML(n, f, r, bad); }).join('');
		stack(false); spread();
		if (clean) saved = json(); // 자동으로 놓은 자리는 고친 것으로 치지 않는다
		H = 760;
		S.nodes.forEach(function (n) { var e = elOf(n.id); e.style.left = n.x + 'px'; e.style.top = n.y + 'px'; H = Math.max(H, n.y + e.offsetHeight + 60); });
		var ax = laneX(0) + 16, ay = S.nodes.reduce(function (y, n) { return Math.abs(n.x - ax) < NW ? Math.max(y, n.y + elOf(n.id).offsetHeight + 30) : y; }, 48); // 메인 칸 맨 아래의 빈 박스 : 누르면 메인 추가
		$nodes.insertAdjacentHTML('beforeend', '<button type="button" class="adf-add" data-act="addPage" aria-haspopup="dialog" style="left:' + ax + 'px;top:' + ay + 'px">+ 메인 추가</button>');
		H = Math.max(H, ay + 150);
		$('#flowLanes').innerHTML = LANES.map(function (t, i) { return '<div class="adf-lane" style="left:' + laneX(i) + 'px;height:' + H + 'px"><b>' + t + '</b></div>'; }).join('');
		drawZoom();
	}
	function drawZoom() {
		var w = Math.max.apply(null, [WW].concat(S.nodes.map(function (n) { return n.x + NW + 40; })));
		$world.style.transform = 'scale(' + zoom + ')';
		$world.style.width = w + 'px'; $world.style.height = H + 'px';
		$('#flowSize').style.width = w * zoom + 'px'; $('#flowSize').style.height = H * zoom + 'px';
		$('#flowZoom').textContent = Math.round(zoom * 100) + '%';
		drawEdges();
	}
	function mid(el) { var w = $world.getBoundingClientRect(), r = el.getBoundingClientRect(); return [(r.left + r.width / 2 - w.left) / zoom, (r.top + r.height / 2 - w.top) / zoom]; }
	function curve(a, b) { var dx = Math.max(50, Math.abs(b[0] - a[0]) * 0.45); return 'M' + a[0] + ',' + a[1] + ' C' + (a[0] + dx) + ',' + a[1] + ' ' + (b[0] - dx) + ',' + b[1] + ' ' + b[0] + ',' + b[1]; }
	function drawEdges() {
		var f = flow(), r = reach(f), h = '';
		function add(port, to, from, cls) {
			var t = $('.adf-in', elOf(to)), d;
			if (!port || !t) return;
			d = curve(mid(port), mid(t));
			h += '<path class="adf-e' + cls + (r[from] ? '' : ' is-dim') + '" d="' + d + '"/><path class="adf-hit" d="' + d + '" data-from="' + from + '"/>';
		}
		S.nodes.forEach(function (n) {
			T[n.type].slots.forEach(function (s) { var x = resolve(n, s, f); if (x) add($('[data-port="' + s[0] + '"]', elOf(n.id)), x.id, n.id, x.auto ? '' : ' is-pick'); });
		});
		S.free.forEach(function (l) { if (byId(l.to)) add($('[data-free="' + l.id + '"]', $nodes), l.to, l.from, ' is-free'); });
		$edges.innerHTML = h;
	}

	/* ----------------------------------------------------------------------
	   5. 위쪽 도구줄, 저장 줄
	   ---------------------------------------------------------------------- */
	function stLabel(f) { return f.status === 'live' ? '운영 중' + (lives(f.entry).length > 1 ? ' ' + f.ratio + '%' : '') : f.status === 'arch' ? '보관' : '초안'; }
	function drawBar() {
		var f = flow(), e = errors(f).length, d = dirty(), p = $('#flowPill');
		$('#flowSel').innerHTML = S.flows.map(function (x) { return '<option value="' + x.id + '"' + (x === f ? ' selected' : '') + '>' + esc(x.name + ' · ' + stLabel(x)) + '</option>'; }).join('');
		p.textContent = stLabel(f); p.className = 'adf-pill' + (f.status === 'live' ? ' is-live' : '');
		$('#flowChk').innerHTML = '검증<span class="adf-cnt' + (e ? ' is-err' : '') + '">' + e + '</span>';
		$('#flowUndo').disabled = !undo.length;
		var wrong = S.flows.filter(function (x) { return x.status === 'live' && errors(x).length; });
		$('#flowState').textContent = busy ? '저장하는 중입니다.' : wrong.length ? '운영 중인 플로우(' + wrong.map(function (x) { return x.name; }).join(', ') + ')에 오류가 있어 저장할 수 없습니다. 검증을 눌러 확인하세요.' : d ? '저장하지 않은 내용이 있습니다.' : '지금 연결이 모든 방문자에게 적용되어 있습니다.';
		$('#flowSave').disabled = busy || !d || wrong.length > 0;
		$('#flowReset').hidden = !d; $('#flowReset').disabled = busy;
	}

	/* ----------------------------------------------------------------------
	   6. 오른쪽 설정 : 플로우 / 박스 / 검증 결과
	   ---------------------------------------------------------------------- */
	function opt(v, t, on) { return '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>'; }
	function chip(t, act, attr, del) { return '<button type="button" class="adm-chipbtn' + (del ? ' is-del' : '') + '" data-act="' + act + '"' + (attr ? ' ' + attr : '') + '>' + esc(t) + '</button>'; }
	function inp(id, v, attr) { return '<input type="text" class="apop-inp" id="' + id + '" value="' + esc(v) + '" autocomplete="off"' + (attr ? ' ' + attr : '') + '>'; }
	function seg(t, f) { return '<div class="adf-seg" role="group" aria-label="' + T[t].label + ' 레이아웃">' + S.layouts[t].map(function (k) { return '<button type="button" data-act="lay" data-t="' + t + '" data-k="' + esc(k) + '" aria-pressed="' + (f.lay[t] === k) + '">' + esc(k) + '</button>'; }).join('') + '</div>'; }
	function sideIssues(f) {
		var is = issues(f), e = is.some(function (i) { return i.err; });
		return '<div class="adf-row"><h3>' + esc(f.name) + ' 검증</h3>' + chip('플로우 설정', 'desel') + '</div><p class="adf-note">' + (e ? '빨간 항목을 해결해야 운영할 수 있습니다.' : '오류가 없습니다. 운영할 수 있습니다.') + '</p><h4>결과</h4>' +
			(is.map(function (i) { return '<button type="button" class="adf-iss' + (i.err ? ' is-err' : '') + '" data-act="goto" data-to="' + (i.id || '') + '">' + (i.err ? '오류 · ' : '확인 · ') + esc(i.t) + '<small>' + esc(i.s) + '</small></button>'; }).join('') || '<p class="adf-note">문제 없음</p>') +
			'<p class="adf-note">시작 메인과 GNB에서 따라갈 수 있는 페이지만 검사합니다. 흐린 박스는 이 플로우에서 쓰이지 않는 페이지입니다.</p>';
	}
	function sideFlow(f) {
		var peer = lives(f.entry), other = S.flows.filter(function (x) { return x.status === 'live' && x.entry !== f.entry; });
		var h = '<h3>플로우 설정</h3><p class="adf-note">' + esc(f.copied ? f.copied + '에서 복제' : '새로 만든 플로우') + (f.updated ? ' · 수정 ' + esc(f.updated) : '') + '</p>' +
			'<label for="fName">이름</label>' + inp('fName', f.name, 'maxlength="30"') +
			'<label for="fStatus">상태</label><select class="apop-sel" id="fStatus">' + opt('draft', '초안', f.status === 'draft') + opt('live', '운영 중', f.status === 'live') + opt('arch', '보관', f.status === 'arch') + '</select>';
		if (f.status === 'live' && peer.length > 1) h += '<label for="fRatio">방문자 비율 (%)</label><input type="number" class="apop-inp" id="fRatio" min="0" max="100" value="' + f.ratio + '"><p class="adf-note">시작 메인이 같은 운영 중 플로우끼리 나눕니다. ' + esc(peer.map(function (x) { return x.name + ' ' + x.ratio + '%'; }).join(', ')) + ' · 합계 ' + peer.reduce(function (a, x) { return a + x.ratio; }, 0) + '%</p>';
		if (f.status === 'live' && other.length) h += '<p class="adf-note">시작 메인이 다른 운영 중 플로우(' + esc(other.map(function (x) { return x.name; }).join(', ')) + ')와는 방문자를 나누지 않고 각자 적용됩니다.</p>';
		h += '<label for="fEntry">시작 메인</label><select class="apop-sel" id="fEntry">' + ofType('main').map(function (m) { return opt(m.id, m.name, m.id === f.entry); }).join('') + '</select>' +
			'<h4>템플릿별 레이아웃</h4>' + LAYT.map(function (t) { return '<label>' + T[t].label + '</label>' + seg(t, f) + (layTodo(t, f.lay[t]) ? '<p class="adf-note">레이아웃 ' + esc(f.lay[t]) + ' 화면은 만들기 전이라 지금은 ' + layShown(t) + ' 화면이 보입니다.</p>' : ''); }).join('') + '<p class="adf-note">' + esc(layDesc('pdp', f.lay.pdp)) + '</p>' +
			'<h4>이 플로우에서 고른 연결</h4>' + pickSlots().map(function (p) { var x = resolve(p[0], p[1], f); return '<div class="adf-line"><span>' + esc(p[0].name + ' · ' + p[1][1]) + '</span><b>' + esc(x ? byId(x.id).name : '연결 없음') + '</b></div>'; }).join('') +
			'<p class="adf-note">박스를 누르면 페이지별 연결과 자유 링크를 고칠 수 있습니다.</p>' +
			'<h4>플로우 관리</h4><div class="adf-row">' + chip('이 플로우 복제', 'dupFlow') + chip('삭제', 'delFlow', f.status === 'live' ? 'disabled title="운영 중인 플로우는 삭제할 수 없습니다"' : S.flows.length < 2 ? 'disabled title="플로우는 하나 이상 있어야 합니다"' : '', true) + '</div>';
		return h;
	}
	function pickSlots() { // 직접 고르는 버튼 [박스, 슬롯]
		var out = [];
		S.nodes.forEach(function (n) { T[n.type].slots.forEach(function (s) { if (ofType(s[2]).length > 1) out.push([n, s]); }); });
		return out;
	}
	function sideNode(n, f) {
		var d = T[n.type], used = reach(f)[n.id];
		var h = '<div class="adf-row"><h3>' + esc(n.name) + '</h3>' + chip('플로우 설정', 'desel') + '</div><p class="adf-note">' + tagOf(n) + ' · ' + (built(n) ? '만듦' : '만들기 전') + ' · ' + esc(f.name) + (used ? '에서 사용 중' : '에서 쓰이지 않음') + '</p>';
		if (n.type === 'mypage') h += '<p class="adf-note">왼쪽 메뉴로 오가는 페이지 ' + MY.length + '개를 박스 하나에 모았습니다.</p>';
		else if (d.no) h += '<p class="adf-note">틀은 하나이고 ' + (d.param ? d.param + '에 따라 다른 페이지가 됩니다.' : '플로우마다 레이아웃만 고릅니다.') + '</p>';
		if (own(n)) h += '<label for="nName">페이지 이름</label>' + inp('nName', n.name, 'maxlength="30"');
		if (d.slots.length) h += '<h4>버튼별 연결 (규칙 링크)</h4>' + d.slots.map(function (s) {
			var x = resolve(n, s, f), to = T[s[2]];
			return '<div class="adf-card' + (x ? '' : ' is-miss') + '"><strong>' + s[1] + '</strong><p>갈 수 있는 유형: ' + to.label + (to.param ? ' · ' + to.param + ' 전달' : '') + '</p>' +
				(x && x.auto ? '<div class="adf-card__fix">' + LOCK + esc(byId(x.id).name) + ' · 규칙으로 고정</div>' :
					'<select class="apop-sel" data-slot="' + n.id + '.' + s[0] + '" aria-label="' + s[1] + ' 연결">' + opt('', '연결 안 함', !x) + ofType(s[2]).map(function (m) { return opt(m.id, m.name, x && x.id === m.id); }).join('') + '</select>') + '</div>';
		}).join('');
		if (n.type === 'mypage') h += '<h4>마이페이지 안의 페이지 ' + MY.length + '개</h4><div class="adf-side__subs">' + mySubs(function (p) { return '<div class="adf-line"><span>' + esc(p.name) + '</span><span class="adf-pill">' + (p.path ? '만듦' : '만들기 전') + '</span></div>'; }) + '</div>';
		if (!used && ADDED.indexOf(n.id) > -1) h += '<p class="adf-note">아직 이 페이지로 오는 버튼이 없습니다. 다른 박스의 자유 링크에서 고를 수 있습니다.</p>';
		if (d.selfs.length) h += '<h4>페이지 안 동작 ↻</h4>' + d.selfs.map(function (s) { return '<div class="adf-line"><span>' + s + '</span><span class="adf-pill">이동 없음</span></div>'; }).join('');
		if (d.lay) h += '<h4>' + esc(f.name) + '의 레이아웃</h4>' + seg(n.type, f) + '<p class="adf-note">' + esc(layDesc(n.type, f.lay[n.type])) + '. 버튼이 같아서 레이아웃을 바꿔도 링크는 그대로입니다.' + (n.type === 'pdp' ? ' 노랑·파랑 블록은 상세 시안 확정 후 정합니다.' : '') + '</p>' +
			'<h4>레이아웃 목록</h4>' + S.layouts[n.type].map(function (k) {
				var who = S.flows.filter(function (x) { return x.lay[n.type] === k; }).map(function (x) { return x.name; });
				return '<div class="adf-line"><span>레이아웃 ' + esc(k) + '<small>' + esc((built(n) ? (layTodo(n.type, k) ? '만들기 전' : '만듦') + ' · ' : '') + (who.length ? who.join(', ') + '에서 사용' : '사용 안 함')) + '</small></span>' + (who.length || (built(n) && !layTodo(n.type, k)) ? '' : chip('삭제', 'delLay', 'data-t="' + n.type + '" data-k="' + esc(k) + '"', true)) + '</div>';
			}).join('') + '<label for="newLay">레이아웃 추가</label><div class="adf-row">' + inp('newLay', '', 'maxlength="10" placeholder="예: ' + (n.type === 'pdp' ? 'C' : '03') + '"') + chip('추가', 'addLay', 'data-t="' + n.type + '"') + '</div>';
		if (n.type === 'store') h += '<h4>매장 목록</h4>' + S.stores.map(function (s) {
			return '<div class="adf-card"><div class="adf-row"><strong>' + esc(s.name) + '</strong>' + (s.base ? '<span class="adf-pill">기본 · 삭제 불가</span>' : chip(s.pub ? '비공개로' : '공개로', 'pubStore', 'data-k="' + s.id + '"') + chip('삭제', 'delStore', 'data-k="' + s.id + '"', true)) + '</div><p>' + s.sid + ' · ' + (s.pub ? '공개' : '비공개') + '</p><div class="adf-row adf-row--top"><code>' + storeUrl(s) + '</code>' + chip('복사', 'copyUrl', 'data-k="' + storeUrl(s) + '"') + '</div>' +
				(s.base ? '' : '<label for="slug-' + s.id + '">링크값 수정</label>' + inp('slug-' + s.id, s.slug, 'data-slug="' + s.id + '" maxlength="40"')) + '</div>';
		}).join('') + '<h4>테마 매장 추가</h4><label for="newStore">매장 이름</label>' + inp('newStore', '', 'maxlength="20" placeholder="예: 홈리빙"') + '<label for="newSlug">링크값 (비우면 매장 ID로 자동)</label>' + inp('newSlug', '', 'maxlength="40" placeholder="예: home-living"') + '<div class="adf-row adf-row--top">' + chip('매장 만들기', 'addStore') + '</div><p class="adf-note">매장 ID와 링크값이 바로 생기고 비공개로 시작합니다. 링크값은 영문 소문자, 숫자, -만 쓸 수 있습니다.</p>';
		var fl = S.free.filter(function (l) { return l.from === n.id; });
		h += '<h4>자유 링크 (배너·텍스트·버튼)</h4>' + (fl.map(function (l) { return '<div class="adf-line"><span>' + esc(l.label) + '<small>→ ' + esc(toName(l)) + '</small><small>' + esc(freeState(l)) + '</small></span>' + chip('삭제', 'delFree', 'data-k="' + l.id + '"', true) + '</div>'; }).join('') || '<p class="adf-note">없음. 추가하면 모든 플로우에 똑같이 쓰입니다.</p>') +
			spotField(n) + '<label for="frLabel">문구</label>' + inp('frLabel', '', 'maxlength="40" placeholder="예: 봄 신상 쿠폰"') + '<div class="adf-guess" id="frGuess" aria-live="polite"></div>' +
			'<label for="frTo">연결할 곳</label><select class="apop-sel" id="frTo">' + opt('', '페이지를 골라 주세요') + S.nodes.map(function (m) {
				if (m.type === 'gnb') return '';
				if (m.type === 'store') return S.stores.map(function (s) { return opt('store|' + s.name, '특화매장 · ' + s.name + (s.pub ? '' : ' (비공개)')); }).join('');
				return opt(m.id + '|', (T[m.type].no ? '템플릿' + T[m.type].no : m.type === 'main' ? '메인' : '단일 페이지') + ' · ' + m.name) +
					(m.type === 'mypage' ? MY.map(function (p) { return opt('mypage|' + p.name, '마이페이지 · ' + p.name); }).join('') : '');
			}).join('') + '</select><label for="frVal">값 (기획전 번호, 카테고리 이름 등)</label>' + inp('frVal', '', 'maxlength="40" placeholder="예: 기획전 2501"') + '<div class="adf-row adf-row--top">' + chip('자유 링크 추가', 'addFree') + '</div>' + (picky(n) ? '' : '<p class="adf-note">이 박스는 화면의 버튼을 고를 수 없어 연결도에 기록만 됩니다. 만든 메인에서는 배너를 골라 실제로 이동하게 할 수 있습니다.</p>');
		if (own(n)) h += '<h4>페이지 관리</h4>' + chip('이 페이지 삭제', 'delPage', '', true);
		return h;
	}
	function drawSide() {
		var f = flow(), n = sel && byId(sel), top = $side.scrollTop, key = cur + '/' + sel;
		$side.innerHTML = sel === '#issues' ? sideIssues(f) : n ? sideNode(n, f) : sideFlow(f);
		$side.scrollTop = drawSide.key === key ? top : 0;
		drawSide.key = key;
		if (n) loadSpots(n);
	}
	function render() {
		if (!S) return;
		if (sel && sel !== '#issues' && !byId(sel)) sel = null;
		cur = flow().id;
		drawCanvas(); drawBar(); drawSide(); drawList();
	}
	function pick(id) { sel = id; render(); }
	function scrollTo(id) { var n = byId(id); if (n) $cv.scrollTo({ left: Math.max(0, n.x * zoom - 60), top: Math.max(0, n.y * zoom - 40), behavior: 'smooth' }); }

	/* ----------------------------------------------------------------------
	   7. 창 : 새 플로우, 페이지 추가, 삭제 확인, 미리보기
	   ---------------------------------------------------------------------- */
	var opener = null, pv = null;
	function dlg(title, body, okText, okAct, keep) {
		if ($dlg.hidden) opener = document.activeElement;
		$('#flowDlgTitle').textContent = title;
		$('#flowDlgBody').innerHTML = body;
		$('#flowDlgFt').innerHTML = (keep || '<button type="button" class="adm-set__undo" data-act="close">취소</button>') + '<button type="button" class="apop-ok" data-act="' + okAct + '">' + okText + '</button>';
		$dlg.hidden = false;
		($('input,select', $('#flowDlgBody')) || $('.apop-ok', $dlg)).focus();
	}
	function close() { $dlg.hidden = true; pv = null; if (opener && document.contains(opener)) opener.focus(); opener = null; }
	function drawPv() { // 미리보기 : 버튼을 눌러 따라가 본다
		var f = flow(), c = pv[pv.length - 1], n = byId(c.id), d = T[n.type], g = byId('gnb');
		function go(node, s) { var x = resolve(node, s, f); return chip(s[1] + (x ? '' : ' (연결 없음)'), 'pvGo', x ? 'data-to="' + x.id + '"' : 'disabled'); }
		var h = '<div class="adf-pv__path">' + pv.map(function (p, i) { return '<button type="button" data-act="pvBack" data-k="' + i + '">' + esc(byId(p.id).name) + '</button>'; }).join(' › ') + '</div>' +
			'<div class="adf-pv__gnb">' + T.gnb.slots.map(function (s) { return go(g, s); }).join('') + '</div>' +
			'<div class="adf-pv__page"><small>' + tagOf(n) + (built(n) ? '' : ' · 만들기 전') + '</small><h4>' + esc(n.name) + '</h4><div class="adf-pv__val">' + esc(c.p || d.sample || '') + '</div>' +
			(d.lay ? '<p class="adf-note">' + esc(layDesc(n.type, f.lay[n.type])) + '</p>' + (n.type === 'pdp' ? layMini(f.lay.pdp) : '') : '') +
			'<div class="adf-pv__acts">' + d.slots.map(function (s) { return go(n, s); }).join('') + d.selfs.map(function (s) { return chip('↻ ' + s, 'pvSelf'); }).join('') +
			(n.type === 'mypage' ? MY.map(function (p) { return p.name === c.p ? '' : chip(p.name, 'pvGo', 'data-to="mypage" data-k="' + esc(p.name) + '"'); }).join('') : '') +
			S.free.filter(function (l) { return l.from === n.id; }).map(function (l) { return chip(l.label, 'pvGo', byId(l.to) ? 'data-to="' + l.to + '" data-k="' + esc(l.param) + '"' : 'disabled'); }).join('') + '</div></div>';
		dlg('미리보기 · ' + f.name, h, '닫기', 'close', (built(n) ? '<a class="adm-hd__view adm-hd__view--ln" href="' + esc(L.url(PAGES[n.id].path)) + '" target="_blank" rel="noopener">실제 화면 열기</a>' : '') + '<button type="button" class="adm-set__undo" data-act="pvReset">처음부터</button>');
		$('.apop-ok', $dlg).focus();
	}

	/* ----------------------------------------------------------------------
	   8. 누르기
	   ---------------------------------------------------------------------- */
	function val(id) { return $('#' + id).value.replace(/\s+/g, ' ').trim(); }
	function slugErr(v, id) {
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) return '링크값은 영문 소문자, 숫자, -만 쓸 수 있습니다';
		return S.stores.some(function (s) { return s.slug === v && s.id !== id; }) ? '이미 쓰는 링크값입니다: /store/' + v : '';
	}
	function zoomTo(z) { zoom = Math.max(0.3, Math.min(1.4, Math.round(z * 100) / 100)); drawZoom(); }
	var ACT = {
		newFlow: function () { dlg('새 플로우', '<label for="nfName">이름</label>' + inp('nfName', (S.flows.length + 1) + '안', 'maxlength="30"') + '<label for="nfFrom">시작 방식</label><select class="apop-sel" id="nfFrom">' + opt('', '빈 플로우') + S.flows.map(function (x) { return opt(x.id, x.name + ' 복제', x.id === cur); }).join('') + '</select><p class="adf-note">규칙으로 고정된 연결은 어느 쪽이든 자동으로 들어갑니다. 초안으로 시작합니다.</p>', '만들기', 'mkFlow'); },
		mkFlow: function () {
			var name = val('nfName') || (S.flows.length + 1) + '안', src = S.flows.filter(function (x) { return x.id === $('#nfFrom').value; })[0], m = ofType('main')[0].id;
			close(); addFlow(name, src || { name: '', entry: m, lay: LAYT.reduce(function (o, t) { o[t] = S.layouts[t][0]; return o; }, {}), links: { 'gnb.logo': m, 'gnb.mhome': m } });
		},
		dupFlow: function () { addFlow((flow().name + ' 복사').slice(0, 30), flow()); },
		delFlow: function () { dlg(flow().name + ' 삭제', '<p>이 플로우에서 고른 연결과 레이아웃이 사라집니다. 페이지와 자유 링크는 남습니다.</p>', '삭제', 'delFlowOk'); },
		delFlowOk: function () { close(); mut(function () { S.flows = S.flows.filter(function (x) { return x.id !== cur; }); }, false); },
		issues: function () { pick('#issues'); },
		desel: function () { pick(null); },
		'goto': function (b) { var id = b.getAttribute('data-to'); pick(id || null); if (id) scrollTo(id); },
		preview: function () { pv = [{ id: flow().entry }]; drawPv(); },
		pvGo: function (b) { pv.push({ id: b.getAttribute('data-to'), p: b.getAttribute('data-k') }); drawPv(); },
		pvBack: function (b) { pv = pv.slice(0, +b.getAttribute('data-k') + 1); drawPv(); },
		pvReset: function () { pv = pv.slice(0, 1); drawPv(); },
		pvSelf: function () { toast('페이지를 옮기지 않고 같은 화면에서 바뀝니다'); },
		close: close,
		addPage: function () { dlg('메인 추가', '<label for="apName">이름 (비우면 자동)</label>' + inp('apName', '', 'maxlength="30" placeholder="예: 메인06"') + '<p class="adf-note">메인만 페이지로 추가합니다. 상품상세, 장바구니 같은 템플릿은 박스를 눌러 레이아웃을 추가하고, 특화매장은 매장 목록에서 추가하세요.</p>', '추가', 'mkPage'); },
		mkPage: function () {
			var name = val('apName') || '메인' + ('0' + (ofType('main').length + 1)).slice(-2), id = newId('m');
			close(); mut(function () { S.nodes.push({ id: id, type: 'main', name: name, x: null, y: null }); sel = id; }, false);
			scrollTo(id); toast(name + '을(를) 추가했습니다');
		},
		delPage: function () {
			var n = byId(sel), on = S.flows.filter(function (f) { return f.status === 'live' && f.entry === n.id; });
			if (on.length) { toast('운영 중인 플로우(' + on[0].name + ')의 시작 메인이라 삭제할 수 없습니다'); return; }
			var c = 0, fr = S.free.filter(function (l) { return l.to === n.id; }).length;
			S.flows.forEach(function (f) { Object.keys(f.links).forEach(function (k) { if (f.links[k] === n.id) c++; }); });
			dlg(n.name + ' 삭제', '<p>플로우의 연결 ' + c + '개가 끊깁니다.' + (fr ? ' 이 페이지로 오는 자유 링크 ' + fr + '개는 끊긴 링크로 표시됩니다.' : '') + ' 저장하기 전에는 실행 취소로 되살릴 수 있습니다.</p>', '삭제', 'delPageOk');
		},
		delPageOk: function () {
			var id = sel; close();
			mut(function () {
				S.nodes = S.nodes.filter(function (n) { return n.id !== id; });
				S.free = S.free.filter(function (l) { return l.from !== id; });
				S.flows.forEach(function (f) { Object.keys(f.links).forEach(function (k) { if (f.links[k] === id) delete f.links[k]; }); if (f.entry === id) f.entry = ofType('main')[0].id; });
			}, false);
		},
		lay: function (b) { mut(function () { flow().lay[b.getAttribute('data-t')] = b.getAttribute('data-k'); }); },
		addLay: function (b) {
			var t = b.getAttribute('data-t'), v = val('newLay');
			if (!v) { toast('레이아웃 이름을 입력해 주세요'); return; }
			if (S.layouts[t].indexOf(v) > -1) { toast('같은 이름의 레이아웃이 있습니다'); return; }
			mut(function () { S.layouts[t].push(v); }, false); toast(T[t].label + ' 레이아웃 ' + v + '을(를) 추가했습니다');
		},
		delLay: function (b) { mut(function () { var t = b.getAttribute('data-t'); S.layouts[t] = S.layouts[t].filter(function (k) { return k !== b.getAttribute('data-k'); }); }, false); },
		addStore: function () {
			var name = val('newStore'), seq = S.storeSeq + 1, sid = 'store_' + ('000' + seq).slice(-Math.max(4, String(seq).length)), slug = val('newSlug').toLowerCase() || sid.replace('_', '-'), err = slugErr(slug);
			if (!name) err = '매장 이름을 입력해 주세요';
			else if (S.stores.some(function (s) { return s.name === name; })) err = '같은 이름의 매장이 있습니다';
			if (err) { toast(err); return; }
			mut(function () { S.storeSeq = seq; S.stores.push({ id: newId('s'), sid: sid, slug: slug, name: name, base: false, pub: false }); }, false);
			toast(name + ' 매장을 비공개로 만들었습니다 · /store/' + slug);
		},
		pubStore: function (b) { mut(function () { var s = S.stores.filter(function (x) { return x.id === b.getAttribute('data-k'); })[0]; s.pub = !s.pub; }, false); },
		delStore: function (b) { mut(function () { S.stores = S.stores.filter(function (x) { return x.id !== b.getAttribute('data-k'); }); }, false); toast('매장을 삭제했습니다. 실행 취소로 되살릴 수 있습니다'); },
		copyUrl: function (b) { var u = b.getAttribute('data-k'); navigator.clipboard.writeText(u).then(function () { toast(u + ' 복사했습니다'); }, function () { toast('복사하지 못했습니다: ' + u); }); },
		addFree: function () {
			var label = val('frLabel'), to = $('#frTo').value.split('|'), v = val('frVal'), o = { id: newId('l'), from: sel, label: label }, sp = $('#frSpot'), old = null;
			if (sp && !sp.value) { toast('누르는 곳을 골라 주세요'); sp.focus(); return; }
			if (picky(byId(sel)) && !sp) { toast('배너 목록을 읽은 뒤에 추가해 주세요'); return; }
			if (!label) { toast('문구를 입력해 주세요'); return; }
			if (!to[0]) { toast('연결할 곳을 골라 주세요'); $('#frTo').focus(); return; }
			if (sp && sp.value !== 'none') { var s = SP[sel][+sp.value]; o.sel = s.sel; o.spot = s.text; old = linkAt(sel, s); }
			o.to = to[0]; o.param = to[1] || v.slice(0, 40);
			if (T[byId(o.to).type].param && !o.param) { toast(T[byId(o.to).type].label + '은(는) ' + T[byId(o.to).type].param + ' 값이 필요합니다'); return; }
			mut(function () { S.free = S.free.filter(function (l) { return l !== old; }); S.free.push(o); }, false); // 배너 하나에 링크 하나
			toast(label + (old ? ' 연결을 바꿨습니다' : ' 링크를 추가했습니다') + (!o.sel ? '' : FLOW.target(o) ? '. 저장하면 실제로 이동합니다' : '. 페이지를 만들면 이동합니다'));
		},
		delFree: function (b) { mut(function () { S.free = S.free.filter(function (l) { return l.id !== b.getAttribute('data-k'); }); }, false); },
		mySub: function (b) { // 묶음을 접고 펼친 만큼 아래 박스도 함께 올리고 내린다. 고친 것으로 치지 않는다
			var g = b.getAttribute('data-k'), n = byId('mypage'), clean = !dirty(), h = elOf(n.id).offsetHeight, f = flow();
			myOpen[g] = !myOpen[g];
			elOf(n.id).outerHTML = nodeHTML(n, f, reach(f), {});
			var d = elOf(n.id).offsetHeight - h;
			S.nodes.forEach(function (x) { if (x !== n && Math.abs(x.x - n.x) < NW && x.y >= n.y + h) x.y = Math.max(40, x.y + d); });
			if (clean) saved = json();
			render();
			$('[data-k="' + g + '"]', $nodes).focus();
		},
		useGuess: function (b) { $('#frTo').value = b.getAttribute('data-to'); $('#frVal').value = b.getAttribute('data-v'); $$('.adm-chipbtn', $('#frGuess')).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); },
		undo: function () { if (undo.length) { S = JSON.parse(undo.pop()); render(); } },
		zin: function () { zoomTo(zoom + 0.1); },
		zout: function () { zoomTo(zoom - 0.1); },
		fit: function () { zoomTo(($cv.clientWidth - 8) / WW); $cv.scrollTo(0, 0); },
		tidy: function () { mut(function () { stack(true); }, false); },
		reset: function () { load(FLOW.get()); toast('저장된 연결로 되돌렸습니다'); }
	};
	function addFlow(name, src) {
		mut(function () {
			var id = newId('f');
			S.flows.push({ id: id, name: name, status: 'draft', ratio: 0, entry: src.entry, lay: clone(src.lay), copied: src.name, updated: '', links: clone(src.links) });
			cur = id; sel = null;
		});
		toast(name + ' 플로우를 초안으로 만들었습니다');
	}
	function onClick(e) {
		var b = e.target.closest('[data-act]');
		if (b && !b.disabled && S) ACT[b.getAttribute('data-act')](b);
	}
	$map.addEventListener('click', onClick);
	$dlg.addEventListener('click', function (e) { if (e.target === $dlg) close(); else onClick(e); });
	$dlg.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.isComposing) { e.preventDefault(); $('.apop-ok', $dlg).click(); } });
	$('#flowSel').addEventListener('change', function () { cur = this.value; render(); });

	$side.addEventListener('input', function (e) { if (e.target.id === 'frLabel') drawGuess(); });
	$side.addEventListener('change', function (e) {
		if (e.target.id === 'frSpot') { // 고른 배너의 글자를 문구에 넣고 추천을 보여 준다
			var sp = e.target.value === '' || e.target.value === 'none' ? null : SP[sel][+e.target.value];
			$('#frImg').innerHTML = sp && sp.img ? '<img class="adf-spot" src="' + esc(sp.img) + '" alt="고른 배너의 사진">' : '';
			$('#frLabel').value = sp ? sp.text.slice(0, 40).trim() : '';
			drawGuess();
			return;
		}
		var t = e.target, f = flow(), v = t.value.replace(/\s+/g, ' ').trim(), slot = t.getAttribute('data-slot'), slug = t.getAttribute('data-slug');
		if (slot) mut(function () { if (v) f.links[slot] = v; else delete f.links[slot]; });
		else if (slug) {
			var st = S.stores.filter(function (x) { return x.id === slug; })[0], err = slugErr(v.toLowerCase(), slug);
			if (err) { toast(err); t.value = st.slug; return; }
			mut(function () { st.slug = v.toLowerCase(); }, false);
		}
		else if (t.id === 'fName' || t.id === 'nName') { if (v) mut(function () { (t.id === 'fName' ? f : byId(sel)).name = v; }, t.id === 'fName'); else t.value = (t.id === 'fName' ? f : byId(sel)).name; }
		else if (t.id === 'fRatio') mut(function () { f.ratio = Math.max(0, Math.min(100, Math.round(+v) || 0)); });
		else if (t.id === 'fEntry') {
			var old = f.entry;
			mut(function () { // 로고와 모바일 홈 버튼은 따로 바꾼 적이 없으면 시작 메인을 따라간다
				f.entry = v;
				['gnb.logo', 'gnb.mhome'].forEach(function (k) { if (!f.links[k] || f.links[k] === old) f.links[k] = v; });
				if (f.status === 'live') { share(old); share(v); }
			});
			toast('시작 메인을 ' + byId(v).name + '(으)로 바꿨습니다. 로고와 모바일 홈 버튼도 함께 확인해 주세요');
		}
		else if (t.id === 'fStatus') {
			var n = v === 'live' ? errors(f).length : 0;
			if (n) { toast('오류 ' + n + '개를 해결해야 운영할 수 있습니다'); pick('#issues'); return; }
			mut(function () { f.status = v; f.ratio = 0; share(f.entry); });
			if (v === 'live' && lives(f.entry).length > 1) toast('시작 메인이 같은 운영 중 플로우가 ' + lives(f.entry).length + '개라 방문자를 나눕니다');
		}
	});
	document.addEventListener('keydown', function (e) {
		if (e.key === 'Escape' && !$dlg.hidden) { close(); return; }
		if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && shown() && $dlg.hidden && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); ACT.undo(); }
	});

	/* ----------------------------------------------------------------------
	   9. 끌기 : 버튼의 동그라미를 끌면 연결, 박스를 끌면 자리 옮기기, 빈 곳을 끌면 화면 이동
	   ---------------------------------------------------------------------- */
	var drag = null, timer = 0;
	function point(e) { var w = $world.getBoundingClientRect(); return [(e.clientX - w.left) / zoom, (e.clientY - w.top) / zoom]; }
	function under(e) { var u = document.elementFromPoint(e.clientX, e.clientY); return u && $nodes.contains(u) ? u.closest('.adf-node') : null; }
	$cv.addEventListener('pointerdown', function (e) {
		if (e.button || !S || drag || e.target.closest('[data-act]')) return;
		var r = $cv.getBoundingClientRect();
		if (e.clientX > r.left + $cv.clientWidth || e.clientY > r.top + $cv.clientHeight) return; // 스크롤바
		var el = e.target.closest('.adf-node'), port = e.target.closest('[data-port]'), hit = e.target.closest('.adf-hit'), n = el && byId(el.getAttribute('data-id'));
		if (hit) { pick(hit.getAttribute('data-from')); return; }
		if (port) {
			var s = T[n.type].slots.filter(function (x) { return x[0] === port.getAttribute('data-port'); })[0], x = resolve(n, s, flow());
			if (x && x.auto) { toast(s[1] + ' → ' + byId(x.id).name + ': 규칙으로 고정된 연결입니다'); return; }
			drag = { k: 'link', n: n, s: s, from: mid(port) };
			$world.classList.add('is-linking');
			ofType(s[2]).forEach(function (m) { elOf(m.id).classList.add('is-ok'); });
			timer = setInterval(edge, 16);
		} else if (el) drag = { k: 'move', n: n, el: el, ox: n.x, oy: n.y, snap: json() };
		else { drag = { k: 'pan', left: $cv.scrollLeft, top: $cv.scrollTop }; $cv.classList.add('is-pan'); }
		drag.x = e.clientX; drag.y = e.clientY; drag.last = e;
		e.preventDefault();
		try { $cv.setPointerCapture(e.pointerId); } catch (_) {}
	});
	function edge() { // 연결선을 끌고 가장자리에 가면 화면이 따라 움직인다
		var r = $cv.getBoundingClientRect(), e = drag.last;
		$cv.scrollTop += e.clientY > r.bottom - 40 ? 10 : e.clientY < r.top + 40 ? -10 : 0;
		$cv.scrollLeft += e.clientX > r.right - 40 ? 10 : e.clientX < r.left + 40 ? -10 : 0;
		$tmp.setAttribute('d', curve(drag.from, point(e)));
		var u = under(e);
		$$('.is-hover', $nodes).forEach(function (x) { if (x !== u) x.classList.remove('is-hover'); });
		if (u && u.classList.contains('is-ok')) u.classList.add('is-hover');
	}
	$cv.addEventListener('pointermove', function (e) {
		if (!drag) return;
		var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
		drag.last = e;
		if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
		if (drag.k === 'link') edge();
		else if (!drag.moved) return;
		else if (drag.k === 'pan') { $cv.scrollLeft = drag.left - dx; $cv.scrollTop = drag.top - dy; }
		else {
			drag.n.x = Math.min(20000, Math.max(0, Math.round(drag.ox + dx / zoom))); drag.n.y = Math.min(50000, Math.max(40, Math.round(drag.oy + dy / zoom)));
			drag.el.style.left = drag.n.x + 'px'; drag.el.style.top = drag.n.y + 'px';
			drawEdges();
		}
	});
	function drop(e) { // e 가 없으면 취소
		var d = drag;
		if (!d) return;
		drag = null; clearInterval(timer);
		$cv.classList.remove('is-pan');
		if (d.k === 'link') {
			var u = e && under(e), t = u && byId(u.getAttribute('data-id'));
			$tmp.setAttribute('d', ''); $world.classList.remove('is-linking');
			$$('.is-ok,.is-hover', $nodes).forEach(function (x) { x.classList.remove('is-ok', 'is-hover'); });
			if (!t || (t === d.n && !d.moved)) return;
			if (t.type !== d.s[2]) { toast(d.s[1] + '은(는) ' + T[d.s[2]].label + ' 유형에만 연결할 수 있습니다'); return; }
			mut(function () { flow().links[d.n.id + '.' + d.s[0]] = t.id; });
			toast(d.s[1] + ' → ' + t.name + '(으)로 연결했습니다');
		} else if (d.k === 'move') {
			if (!e) { d.n.x = d.ox; d.n.y = d.oy; render(); }
			else if (d.moved) { undo.push(d.snap); render(); }
			else pick(d.n.id);
		} else if (e && !d.moved && sel) pick(null);
	}
	$cv.addEventListener('pointerup', drop);
	$cv.addEventListener('pointercancel', function () { drop(null); });
	$nodes.addEventListener('click', function (e) { // 키보드(Enter)로 박스 고르기. 마우스는 위에서 처리한다
		var b = e.detail === 0 && e.target.closest('.adf-node__name');
		if (b) { var id = b.closest('.adf-node').getAttribute('data-id'); pick(id); $('.adf-node__name', elOf(id)).focus(); }
	});

	/* ----------------------------------------------------------------------
	   10. 탭, 불러오기, 저장
	   ---------------------------------------------------------------------- */
	var $tabs = $$('[role="tab"]', $view);
	function tab(b) {
		$tabs.forEach(function (x) { var on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
		var map = b.id === 'linkTabMap';
		$view.classList.toggle('is-map', map);
		$('#linkDesc').textContent = map ? '버튼의 동그라미를 끌어 박스에 놓으면 연결됩니다. 회색 선은 규칙으로 고정된 연결입니다.' : '만든 페이지와 버튼별 연결입니다. 팝업의 "링크선택"도 이 페이지 목록을 씁니다.';
		$('#admCont').scrollTop = 0;
	}
	$tabs.forEach(function (b, i) {
		b.addEventListener('click', function () { tab(b); });
		b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { var n = $tabs[1 - i]; tab(n); n.focus(); } });
	});
	function load(o) {
		if (!o) return;
		S = clone(o); base = S.v; delete S.v;
		ADDED.forEach(function (k) { if (!byId(k)) S.nodes.push({ id: k, type: k, name: T[k].label, x: null, y: null }); });
		saved = json(); undo = [];
		$('#flowNone').hidden = true; $('#flowBody').hidden = false;
		render();
	}
	$('#flowForm').addEventListener('submit', function (e) {
		e.preventDefault();
		if ($('#flowSave').disabled) return;
		var sent = json(), body = JSON.parse(sent);
		body.base = base; busy = true; drawBar();
		fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
			return r.json().catch(function () { return {}; }).then(function (d) {
				if (!r.ok || !d.flow) throw new Error(d.error || '저장하지 못했습니다. 잠시 뒤 다시 해 주세요.');
				base = d.flow.v; saved = sent; // 저장하는 동안 더 고친 내용은 그대로 둔다
				FLOW.use(d.flow); busy = false; drawBar();
				toast('저장했습니다. 1~2분 뒤부터 모두에게 적용됩니다');
			});
		}).catch(function (err) {
			busy = false; drawBar();
			toast(err instanceof TypeError ? '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요' : err.message);
		});
	});
	FLOW.onChange(function (o) { if (o.v !== base && !busy && !dirty()) load(o); });
	window.addEventListener('beforeunload', function (e) { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
	var width = 0;
	new ResizeObserver(function () { if (S && !width && shown()) render(); width = $cv.clientWidth; }).observe($cv); // 숨어 있다 보이면 그린다
	if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
	drawList();
	load(FLOW.get());
})();
