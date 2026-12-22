/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요. (실제 상품·장바구니 데이터는 개발에서 연결)
   상품 데이터 + 장바구니 담기 : 메인, 상품상세, 장바구니가 이 파일 하나를 같이 읽는다.
   담은 상품은 이 브라우저에만 저장된다 (localStorage 'std-cart-2').

   상품 한 개는 서로 독립인 네 가지로 정한다 (겹칠 수 있음)
   1) type  구성      : 'single' 단일 / 'option' 옵션 / 'set' 세트
   2) sale  판매 방식 : 'normal' 일반 / 'reserve' 예약 / 'digital' 디지털
   3) state 재고 상태 : 'on' 판매중 / 'temp' 일시품절 / 'out' 품절.  stock 이 5개 미만이면 "N개 남음"
   4) engrave 각인 / gift 사은품 / wrap 포장지 : 있으면 적고 없으면 뺀다

   디지털(digital) 정의 : 배송지 없이 바로 구매. 출고예정일·배송비·배송 안내가 없다.
                         화면은 케이스 디자인을 받은 뒤 만든다 (지금은 예시 상품 없음).

   그 밖의 값
   ship 배송비 : free 무료 / cond 조건부 무료(over 원 이상) / paid 유료 / unit 개별단위(per 개마다) / ref 상품상세 참조
                 more:true 면 "배송비 절약상품 보기" 링크
   priceTxt 가격 앞 글자 : 할인가 / 상품쿠폰가 / 중복쿠폰가 / 임직원가 (세트상품은 자동으로 세트가, 없으면 글자 없음)
   msg 배송 안내 문구, nm N+M 행사 문구(금액 계산은 하지 않음)
   ========================================================================== */
(function () {
	var me = document.currentScript || document.querySelector('script[src*="pv_products.js"]');
	var root = new URL('../../', me.src);
	function src(p) { return new URL(p, root).href; }
	var LOW = 5; // 재고가 이 수보다 적으면 남은 수량 표시

	var SIZE = [{ v: 'XXS', etc: '12/31 출고' }, { v: 'XS', etc: '재고 3개' }, { v: 'S' }, { v: 'M', out: true }, { v: 'XL' }];

	/* 옵션 변경 팝업에서 고르는 사은품·포장지 (모든 상품 공통 예시. 상품에 gifts / wraps 가 있으면 그것을 쓴다)
	   장바구니에는 '이름-옵션' 으로 저장한다. 그림은 시안의 예시 이미지 */
	var GIFTS = [{ name: '주얼리 파우치', opt: '네이비' }, { name: '벨벳 안감 휴대용 주얼리 보관함과 은 세척 천 세트', opt: '아이보리' }, { name: '주얼리 파우치', opt: '블랙', out: true }];
	var WRAPS = [{ name: '선물 포장지-아이보리' }, { name: '리본과 메시지 카드가 함께 들어가는 선물 포장지-네이비' }, { name: '선물 포장지-레드', out: true }];

	var PRODUCTS = [
		{ id: 'single', label: '단일상품', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드홈', name: '월넛 원목 거실 수납장 1500', img: 'main-claude/img/gds_md_2.png', price: 150000, day: '2023.06.14', ship: { type: 'free' } },
		{ id: 'option', label: '옵션상품', type: 'option', sale: 'normal', state: 'on', stock: 99,
		  brand: '밤빛마켓', name: '여성 겨울이너 도톰한 피치기모티셔츠', img: 'cart-claude/img/gds-2.png', price: 16900, day: '2023.06.14',
		  ship: { type: 'cond', over: 30000, fee: 3000, more: true },
		  opts: [{ name: '색상', first: true, vals: [{ v: '브라운' }, { v: '화이트' }, { v: '블랙' }] }, { name: '사이즈', vals: SIZE }], pick: ['브라운', 'S'] },
		{ id: 'set', label: '세트상품', type: 'set', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드룩', name: '린넨 셋업 (재킷 + 팬츠)', img: 'main-claude/img/gds_style_4.png', price: 198000, day: '2023.06.14', ship: { type: 'paid', fee: 3000 },
		  opts: [
			{ name: '재킷', vals: [
				{ v: '카키 / 55', img: 'main-claude/img/gds_plan_4.png', title: '린넨 싱글 재킷', price: 129000, etc: '재고 3개' },
				{ v: '카키 / 66', img: 'main-claude/img/gds_plan_4.png', title: '린넨 싱글 재킷', price: 129000 },
				{ v: '카키 / 77', img: 'main-claude/img/gds_plan_4.png', title: '린넨 싱글 재킷', price: 129000, out: true }] },
			{ name: '팬츠', vals: [
				{ v: '카키 / 27', img: 'main-claude/img/gds_plan_5.png', title: '린넨 크롭 팬츠', price: 69000 },
				{ v: '테라코타 / 27', img: 'main-claude/img/gds_plan_6.png', title: '린넨 와이드 팬츠', price: 69000 },
				{ v: '화이트 / 27', img: 'main-claude/img/gds_plan_8.png', title: '린넨 스트레이트 팬츠', price: 69000, out: true }] }],
		  pick: ['카키 / 55', '카키 / 27'] },
		{ id: 'reserve', label: '예약상품', type: 'option', sale: 'reserve', state: 'on', stock: 99,
		  brand: '루에브르', name: '[루에브르][NOIR 12/17 예약배송]Jardin Card Wallet FA6AR223_4color', img: 'cart-claude/img/gds-1.png', price: 94000, day: '2023.06.14', ship: { type: 'free' },
		  msg: '해당 상품은 예약 상품으로 2022년 12월 17일에 순차적으로 출고 됩니다.(공휴일 제외)',
		  opts: [{ name: '색상', first: true, vals: [{ v: 'NOIR' }, { v: 'BEIGE' }, { v: 'BROWN' }, { v: 'IVORY' }] }], pick: ['NOIR'] },
		{ id: 'temp', label: '일시품절', type: 'option', sale: 'normal', state: 'temp', stock: 0,
		  brand: '스탠다드룩', name: '하이넥 케이블 니트 풀오버', img: 'main-claude/img/gds_style_1.png', price: 79000, day: '2023.06.14', ship: { type: 'free' },
		  opts: [{ name: '색상', first: true, vals: [{ v: '그린' }, { v: '아이보리' }] }, { name: '사이즈', vals: SIZE }], pick: ['그린', 'S'] },
		{ id: 'out', label: '품절', type: 'option', sale: 'normal', state: 'out', stock: 0,
		  brand: '스탠다드룩', name: '클래식 워싱 데님 재킷', img: 'main-claude/img/gds_cart_4.png', price: 119000, day: '2023.06.14', ship: { type: 'free' },
		  opts: [{ name: '색상', first: true, vals: [{ v: '블루' }, { v: '블랙' }] }, { name: '사이즈', vals: SIZE }], pick: ['블루', 'XL'] },
		{ id: 'low', label: '5개 미만', type: 'option', sale: 'normal', state: 'on', stock: 2,
		  brand: '스탠다드슈즈', name: '소프트 레더 모카신 로퍼', img: 'main-claude/img/gds_md_5.png', price: 89000, day: '2023.06.14', ship: { type: 'unit', per: 2, fee: 3000 },
		  opts: [{ name: '색상', first: true, vals: [{ v: '브라운' }, { v: '블랙' }] }, { name: '사이즈', vals: [{ v: '250' }, { v: '260' }, { v: '270', out: true }] }], pick: ['브라운', '260'] },
		{ id: 'extra', label: '각인·사은품·포장지', type: 'option', sale: 'normal', state: 'on', stock: 3,
		  brand: '스탠다드주얼리', name: '블루 스톤 드롭 원터치 귀걸이', img: 'main-claude/img/gds_style_3.png', price: 50000, day: '2023.06.14', ship: { type: 'cond', over: 100000, fee: 3000 },
		  opts: [{ name: '소재', first: true, vals: [{ v: '실버' }, { v: '골드' }] }, { name: '색상', vals: [{ v: '블루' }, { v: '그린' }] }], pick: ['실버', '블루'],
		  engrave: 'HAPPY DAY (명조체)', gift: '주얼리 파우치-네이비', wrap: '선물 포장지-아이보리', msg: '주문 제작 상품으로 출고까지 3일이 걸립니다.', nm: '3개 구매시 1개 무료' },
		{ id: 'optGift', label: '옵션 + 사은품', type: 'option', sale: 'normal', state: 'on', stock: 99,
		  brand: '밤빛마켓', name: '여성 겨울이너 도톰한 피치기모티셔츠', img: 'cart-claude/img/gds-2.png', price: 16900, day: '2023.06.14', ship: { type: 'free' },
		  opts: [{ name: '색상', first: true, vals: [{ v: '브라운' }, { v: '화이트' }, { v: '블랙' }] }], pick: ['브라운'],
		  gift: '코튼 에코백-아이보리', gifts: [{ name: '코튼 에코백', opt: '아이보리' }, { name: '니트 세탁망과 섬유 향수, 보풀 제거기가 들어 있는 겨울 의류 관리 세트', opt: '라벤더' }, { name: '코튼 에코백', opt: '블랙', out: true }] },
		{ id: 'optWrap', label: '옵션 + 포장지', type: 'option', sale: 'normal', state: 'on', stock: 99,
		  brand: '밤빛마켓', name: '여성 겨울이너 도톰한 피치기모티셔츠', img: 'cart-claude/img/gds-2.png', price: 16900, day: '2023.06.14', ship: { type: 'free' },
		  opts: [{ name: '색상', first: true, vals: [{ v: '브라운' }, { v: '화이트' }, { v: '블랙' }] }], pick: ['브라운'],
		  wrap: '선물 포장지-아이보리' },
		{ id: 'nm', label: 'N+M 행사', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드룩', name: '클래식 체크 울 머플러', img: 'main-claude/img/gds_cart_6.png', price: 39000, day: '2023.06.14', ship: { type: 'free' }, nm: '3개 구매시 1개 무료' },
		{ id: 'gift', label: '단일 + 사은품 + 예약', type: 'single', sale: 'reserve', state: 'on', stock: 99,
		  brand: '멀로', name: '멀로 강아지 패딩 겨울옷 일체형 발열 소형견 중형견 대형견 아인 푸퍼 4 라임 스톤 S', img: 'cart-claude/img/gds-3.png', price: 165000, day: '2023.06.14', ship: { type: 'free' },
		  gift: '구매고객 강아지 덴탈껌/고양이 장난감 리필 제공', gifts: [{ name: '구매고객 강아지 덴탈껌/고양이 장난감 리필 제공' }] },
		// 가격 표기 케이스 (cat:'price') : 가격 앞에 붙는 글자만 다르다. price 는 이미 할인된 금액으로 본다 (계산은 정책을 받은 뒤)
		{ id: 'priceDc', cat: 'price', label: '할인가', priceTxt: '할인가', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드룩', name: '더블 브레스트 트렌치 코트', img: 'main-claude/img/gds_cart_8.png', price: 239000, day: '2023.06.14', ship: { type: 'free' } },
		{ id: 'priceCpn', cat: 'price', label: '상품쿠폰가', priceTxt: '상품쿠폰가', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드백', name: '레더 브리프케이스', img: 'main-claude/img/gds_md_6.png', price: 319000, day: '2023.06.14', ship: { type: 'free' } },
		{ id: 'priceCpn2', cat: 'price', label: '중복쿠폰가', priceTxt: '중복쿠폰가', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드백', name: '미니 토트 크로스백', img: 'main-claude/img/gds_md_1.jpg', price: 89000, day: '2023.06.14', ship: { type: 'free' } },
		{ id: 'priceStaff', cat: 'price', label: '임직원가', priceTxt: '임직원가', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드아웃도어', name: '후드 구스다운 패딩 점퍼', img: 'main-claude/img/gds_cart_2.png', price: 199000, day: '2023.06.14', ship: { type: 'free' } },
		// 배송비 케이스 (cat:'ship') : 케이스 확인의 "배송비" 묶음에 모이고, 주문금액이 펼쳐진 채로 담긴다
		{ id: 'shipCond', cat: 'ship', label: '3만원 이상 무료배송', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드룩', name: '그래픽 프린트 반팔 티셔츠', img: 'main-claude/img/gds_md_3.jpg', price: 25000, day: '2023.06.14', ship: { type: 'cond', over: 30000, fee: 3000 } },
		{ id: 'shipPaid', cat: 'ship', label: '배송비 절약상품 보기', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드홈', name: '하이백 메쉬 사무용 의자', img: 'main-claude/img/gds_cart_3.png', price: 128000, day: '2023.06.14', ship: { type: 'paid', fee: 3000 } },
		{ id: 'shipUnit', cat: 'ship', label: 'N개마다 배송비 부과', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드홈', name: '계단형 원목 책장', img: 'main-claude/img/gds_cart_7.png', price: 89000, day: '2023.06.14', ship: { type: 'unit', per: 2, fee: 3000 } },
		{ id: 'ref', cat: 'ship', label: '상품상세 참조', type: 'single', sale: 'normal', state: 'on', stock: 99,
		  brand: '스탠다드홈', name: '원목 바 스툴 의자', img: 'main-claude/img/gds_cart_5.png', price: 68000, day: '2023.06.14', ship: { type: 'ref', fee: 3000 } }
	];
	function picks(list) {
		return list.map(function (o) { return { v: o.name + (o.opt ? '-' + o.opt : ''), name: o.name, opt: o.opt || '', out: !!o.out, src: src(o.img || 'cart-claude/img/opt-gift.jpg') }; });
	}
	PRODUCTS.forEach(function (p) {
		p.picks = { gift: picks(p.gifts || GIFTS), wrap: picks(p.wraps || WRAPS) };
		p.src = src(p.img);
		(p.opts || []).forEach(function (o) { o.vals.forEach(function (v) { if (v.img) v.src = src(v.img); }); });
	});
	function find(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }

	/* 프로모션 코드 (예시) : rate % 할인, 최대 max 원 */
	var PROMOS = { FLASH15: { name: 'FLASH15', rate: 15, max: 10000 } };

	/* 받은 쿠폰 (예시) : 상품금액 min 원 이상. rate % 할인, 최대 max 원 / ship 배송비만큼 할인
	   장바구니에는 상품마다 받은 쿠폰을 적는다 : cpn { 상품id: ['rate', 'ship'] }, cpnAll 은 모든 상품에 rate 쿠폰 적용 */
	var COUPONS = { rate: { min: 20000, rate: 20, max: 20000 }, ship: { min: 20000, ship: true } };

	/* ---------- 장바구니 저장 ---------- */
	// 처음 담겨 있는 상품(sample)을 바꾸면 KEY 끝 번호를 올린다 : 예전에 저장된 장바구니 대신 새 구성이 보인다
	var KEY = 'std-cart-2', seq = 0, listeners = [];
	try { localStorage.removeItem('std-cart'); } catch (e) {}
	function entry(p, o) {
		o = o || {};
		return { k: 'c' + Date.now().toString(36) + (seq++), pid: p.id, opt: o.opt || (p.pick || []).slice(), qty: o.qty || 1, on: p.state === 'on',
			state: o.state || p.state, stock: p.stock,
			engrave: o.engrave || p.engrave || '', gift: o.gift || p.gift || '', wrap: o.wrap || p.wrap || '' };
	}
	function sample() { // 처음 열었을 때 : 단일 / 옵션(판매중 + 일시품절) / 단일 + 사은품 + 예약
		var white = entry(find('option'), { opt: ['화이트', 'XL'], state: 'temp' });
		white.on = false;
		return { login: true, promoBox: false, promo: '', items: [entry(find('single')), entry(find('option')), white, entry(find('gift'))] };
	}
	function load() {
		var o = null;
		try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
		if (!o || !Array.isArray(o.items)) return sample();
		o.items = o.items.filter(function (i) { return find(i.pid); });
		return o;
	}
	var data = load();
	function emit() { listeners.forEach(function (fn) { fn(data); }); }
	function save() {
		try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
		emit();
	}
	function same(a, b) { return a.pid === b.pid && a.opt.join('|') === b.opt.join('|') && a.engrave === b.engrave && a.gift === b.gift && a.wrap === b.wrap; }

	window.pvProducts = { list: PRODUCTS, find: find, promos: PROMOS, coupons: COUPONS, low: LOW };
	window.pvCart = {
		data: function () { return data; },
		item: function (k) { return data.items.filter(function (i) { return i.k === k; })[0]; },
		/* 담기 : 상품상세의 "장바구니" 버튼에서 부른다. 예) pvCart.add('option', { opt: ['블랙', 'S'], qty: 2 }) */
		add: function (pid, o) {
			var p = find(pid);
			if (!p) return;
			var n = entry(p, o), old = data.items.filter(function (i) { return same(i, n); })[0];
			if (old) { old.qty = Math.min(old.qty + n.qty, old.stock || old.qty); data.items.splice(data.items.indexOf(old), 1); }
			data.items.unshift(old || n); // 방금 담은 상품이 맨 위
			save();
		},
		/* 옵션 변경 : more 는 { gift: '사은품명-옵션명', wrap: '포장지명' }. 같은 옵션이 이미 있으면 수량을 합친다. 바꾼 옵션은 살 수 있는 상태가 된다 */
		setOpt: function (k, opt, more) {
			var it = this.item(k);
			if (!it) return;
			var newOpt = it.opt.join('|') !== opt.join('|'), newMore = false;
			['gift', 'wrap'].forEach(function (m) { if (more && more[m] && more[m] !== it[m]) { it[m] = more[m]; newMore = true; } });
			if (!newOpt && !newMore) return;
			it.opt = opt;
			if (newOpt && it.state !== 'on') { it.state = 'on'; it.on = true; it.stock = 99; }
			var dup = it.state === 'on' && data.items.filter(function (i) { return i !== it && same(i, it) && i.state === 'on'; })[0];
			if (dup) { dup.qty = Math.min(dup.qty + it.qty, dup.stock); data.items.splice(data.items.indexOf(it), 1); }
			save();
		},
		change: function (fn) { fn(data); save(); },
		reset: function () { data = sample(); save(); },
		all: function () { data.items = PRODUCTS.map(function (p) { return entry(p); }); save(); },
		onChange: function (fn) { listeners.push(fn); }
	};
	// 다른 탭(메인, 상품상세)에서 담으면 이 탭도 따라 바뀐다
	window.addEventListener('storage', function (e) { if (e.key === KEY) { data = load(); emit(); } });
})();
