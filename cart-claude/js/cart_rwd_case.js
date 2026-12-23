/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요.
   장바구니를 상품 데이터(common-claude/js/pv_products.js)로 그린다.
   HTML 모양은 cart_rwd.html 맨 아래 <template> 틀에 있다. 이 파일은 복사해서 채우기만 한다.
   실서버는 수량 cmUI setPlus/setMinus, 펼침 toggleCont, 금액 계산과 저장은 개발에서 연결.
   ========================================================================== */
$(function () {
	var P = window.pvProducts, C = window.pvCart;
	var $wrap = $('.odr-wrap'), $list = $('.cart-group');
	var STATE = { temp: '일시품절', out: '품절' };
	var opened = { option: true }; // 주문금액을 펼친 상품 (시안처럼 옵션상품만 펼쳐 둠)
	P.list.forEach(function (p) { if (p.cat === 'ship') opened[p.id] = true; }); // 배송비 케이스는 문구가 바로 보이게 펼쳐 둠

	function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
	function minus(n) { return n ? '-' + won(n) : '0'; }

	/* 틀 복사 + 조건(data-if)·데이터(data-t) 채우기 */
	function tpl(id, d) {
		var $el = $($('#' + id).prop('content').firstElementChild.cloneNode(true));
		$el.find('[data-if]').each(function () {
			if (!d[$(this).attr('data-if')]) $(this).remove(); else $(this).removeAttr('data-if');
		});
		$el.find('[data-t]').each(function () { $(this).text(d[$(this).attr('data-t')]).removeAttr('data-t'); });
		return $el;
	}

	/* ---------- 금액 ---------- */
	function on(it) { return it.on && it.state === 'on'; }
	function shipFee(p, gds, qty) {
		var s = p.ship || {};
		if (!qty || p.sale === 'digital' || !s.fee) return 0;
		if (s.type === 'cond') return gds >= s.over ? 0 : s.fee;
		if (s.type === 'unit') return Math.ceil(qty / s.per) * s.fee;
		return s.fee;
	}
	function shipTxt(p) {
		var s = p.ship || {};
		if (s.type === 'cond') return (s.over / 10000) + '만원 이상 무료배송';
		if (s.type === 'unit') return s.per + '개마다 배송비 부과';
		return '';
	}
	function promo() { var d = C.data(); return d.promoBox && d.promo ? P.promos[d.promo] : null; }
	/* 받은 쿠폰 할인 : 상품마다 받은 쿠폰을 더한다 */
	function hasCpn(pid, c) { var d = C.data(); return (c === 'rate' && !!d.cpnAll) || ((d.cpn || {})[pid] || []).indexOf(c) > -1; }
	function gotCpn(pid) { return Object.keys(P.coupons).some(function (c) { return hasCpn(pid, c); }); }
	/* 가격 앞 글자 : 할인 종류에 따라 하나. 없으면 판매가만 보인다. 상품에 정해 둔 글자(priceTxt) > 세트가 > 받은 쿠폰이면 상품쿠폰가 */
	function priceTxt(p) { return p.priceTxt || (p.type === 'set' ? '세트가' : cpnPrice(p) ? '상품쿠폰가' : ''); }
	/* 상품쿠폰가 : 20% 쿠폰을 받았고, 살 수 있는 옵션의 합이 쿠폰 조건 금액 이상일 때 (선택을 풀어도 글자는 그대로) */
	function cpnPrice(p) {
		var sum = 0;
		C.data().items.forEach(function (i) { if (i.pid === p.id && i.state === 'on') sum += p.price * i.qty; });
		return hasCpn(p.id, 'rate') && sum >= P.coupons.rate.min;
	}
	function cpnDc(g) {
		var dc = 0;
		$.each(P.coupons, function (c, o) {
			if (!g.qty || g.gds < o.min || !hasCpn(g.p.id, c)) return;
			dc += o.ship ? g.ship : Math.min(Math.floor(g.gds * o.rate / 100), o.max);
		});
		return dc;
	}
	function calc() {
		var d = C.data(), groups = [], sum = { gds: 0, ship: 0, dc: 0, promo: 0, cnt: 0 }, pr = promo();
		d.items.forEach(function (it) {
			var g = groups.filter(function (x) { return x.p.id === it.pid; })[0];
			if (!g) groups.push(g = { p: P.find(it.pid), items: [], gds: 0, qty: 0, dc: 0 });
			g.items.push(it);
			if (on(it)) { g.gds += g.p.price * it.qty; g.qty += it.qty; }
		});
		groups.forEach(function (g) {
			g.ship = shipFee(g.p, g.gds, g.qty);
			g.dc = cpnDc(g);
			sum.gds += g.gds; sum.ship += g.ship; sum.cnt += g.qty; sum.dc += g.dc;
		});
		// 프로모션 할인 : 전체 할인액을 상품금액 비율로 나누고, 남는 돈은 마지막 상품에
		if (pr && sum.gds) {
			sum.promo = Math.min(Math.floor(sum.gds * pr.rate / 100), pr.max);
			sum.dc += sum.promo;
			var rest = sum.promo, live = groups.filter(function (g) { return g.gds; });
			live.forEach(function (g, i) {
				var part = i === live.length - 1 ? rest : Math.floor(sum.promo * g.gds / sum.gds / 10) * 10;
				g.dc += part;
				rest -= part;
			});
		}
		sum.total = sum.gds + sum.ship - sum.dc;
		return { groups: groups, sum: sum };
	}

	/* ---------- 그리기 ---------- */
	function optLabels(p, it) {
		if (p.type === 'single') return [$('<span>').text('단일상품')];
		return p.opts.map(function (o, i) {
			var v = it.opt[i];
			if (p.type === 'set') return $('<span class="set">').text(o.name + '-' + v);
			return $('<span>').text(o.first ? v : o.name + ' : ' + v);
		});
	}
	function optText(p, it) {
		if (p.type === 'single') return '단일상품';
		return p.type === 'set' ? it.opt.map(function (v, i) { return p.opts[i].name + '-' + v; }).join(', ') : it.opt.join(' / ');
	}

	function drawOpt(p, it) {
		var ok = it.state === 'on', pr = promo(), low = ok && it.stock < P.low;
		var d = {
			priceTxt: ok && priceTxt(p), hasOpt: p.type !== 'single', soldout: !ok, onSale: ok, stateName: STATE[it.state], low: low, stock: it.stock, day: p.day,
			engrave: ok && it.engrave, gift: ok && it.gift, wrap: ok && it.wrap, reserve: ok && p.sale === 'reserve', msg: ok && p.msg,
			nm: ok && p.nm, price: won(p.price * it.qty), promo: ok && it.on && pr && pr.name
		};
		d.etc = d.engrave || d.gift || d.wrap || d.reserve || d.low || d.msg;
		var $o = tpl('tpl_cart_opt', d).attr('data-k', it.k).toggleClass('soldout', !ok);
		$o.find('.chk input').attr('id', 'crt_' + it.k).prop({ disabled: !ok, checked: on(it) });
		$o.find('.chk label').attr('for', 'crt_' + it.k).toggleClass('is-set', p.type === 'set').append(optLabels(p, it));
		$o.find('.pay-opt__del button').attr('aria-label', optText(p, it) + ' 옵션 삭제');
		$o.find('.qty .input').attr('value', it.qty).val(it.qty);
		return $o;
	}
	function drawGroup(g) {
		var p = g.p, live = g.items.some(function (i) { return i.state === 'on'; });
		var temp = g.items.some(function (i) { return i.state === 'temp'; });
		var $g = tpl('tpl_cart_group', {
			soldout: !live, onSale: live, stateName: STATE[temp ? 'temp' : 'out'], brand: p.brand, name: p.name, day: live && p.sale !== 'digital' && p.day,
			total: won(g.gds + g.ship - g.dc), gds: won(g.gds), ship: won(g.ship), dc: minus(g.dc), dcRow: g.dc || (live ? !g.qty : gotCpn(p.id) || promo()), // 품절·일시품절 : 쿠폰이 없으면 할인 줄도 없고, 받은 쿠폰이 있으면 0원 (살 수 없어 할인할 금액이 없음)
			shipTxt: g.qty && shipTxt(p), shipMore: g.qty && (p.ship.type === 'paid' || p.ship.more)
		});
		$g.find('.gdImg img').attr('src', p.src);
		$g.find('.cart-item').toggleClass('soldout', !live).append(g.items.map(function (i) { return drawOpt(p, i); }));
		var id = 'cost_' + p.id, op = !!opened[p.id];
		$g.find('.pay-btm-cost').toggleClass('is-open', op).attr('data-p', p.id);
		$g.find('.pay-btm-cost__tog').attr({ 'aria-controls': id, 'aria-expanded': op }).find('.ir').text(op ? '주문금액 상세 닫기' : '주문금액 상세 보기');
		$g.find('.pay-btm-cost__detail').attr('id', id);
		$g.find('.pay-btm-cost__free, .pay-btm-cost__more, .pay-btm-cost__detail').prop('hidden', !op);
		return $g;
	}
	/* 케이스 확인 패널에서 추가하거나 바꾼 곳을 3초 동안 분홍색 막으로 표시하고, 화면 밖이면 그 자리로 이동
	   3초 안에 다시 그려도 처음부터 다시 시작하지 않게 시작 시각을 기억한다 */
	var FLASH = 3000, flashed = {};
	function flashEl(id) { return id === 'promo' ? $('.promoBx') : $list.find('.pay-btm-cost[data-p="' + id + '"]').closest('li'); }
	function drawFlash() {
		$.each(flashed, function (id, t) {
			var past = Date.now() - t;
			if (past >= FLASH) { delete flashed[id]; return; }
			var $e = flashEl(id);
			if ($e[0]) { $e[0].style.setProperty('--pv-flash', -past + 'ms'); $e.addClass('pv-flash'); }
		});
	}
	function flash(id) {
		var t = flashed[id] = Date.now(), $e = flashEl(id).removeClass('pv-flash');
		if (!$e[0]) return;
		void $e[0].offsetWidth; // 연달아 눌러도 막이 처음부터 다시 보이게
		drawFlash();
		setTimeout(function () { if (flashed[id] === t) { delete flashed[id]; flashEl(id).removeClass('pv-flash'); } }, FLASH);
		var b = $e[0].getBoundingClientRect();
		if (b.top < 60 || b.top > window.innerHeight * 0.6) {
			window.scrollTo({ top: Math.max(0, b.top + window.scrollY - 80), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
		}
	}

	function draw() {
		var d = C.data(), r = calc(), s = r.sum, pr = promo();
		// 다시 그려도 키보드 위치 유지
		var sel = 'button, input, a', idx = $list.find(sel).index(document.activeElement), len = $list.find(sel).length;
		$list.empty().append(r.groups.map(drawGroup));
		drawFlash();
		var $f = $list.find(sel);
		if (idx > -1 && $f.length) ($f.length === len ? $f.eq(idx) : $('#cart_all')).trigger('focus');

		var empty = !d.items.length;
		$wrap.toggleClass('is-empty', empty).toggleClass('is-guest', !d.login).toggleClass('is-promo', !!d.promoBox && !empty);
		$('.payBx .total .prc').toggleClass('sp-tx', empty);
		if (empty) $('.payBx-float[aria-hidden]').attr('aria-hidden', true);

		var ok = d.items.filter(function (i) { return i.state === 'on'; }), n = ok.filter(on).length;
		$('#cart_all').prop({ checked: ok.length > 0 && n === ok.length, disabled: !ok.length });
		var t = { on: n, all: ok.length, items: d.items.length, cnt: s.cnt, gds: won(s.gds), ship: won(s.ship), dc: minus(s.dc), total: won(s.total), save: won(Math.floor(s.gds * 0.02 / 10) * 10) };
		if (pr) { t.promoName = pr.name; t.promoRate = pr.rate; t.promoMax = won(pr.max); }
		$('[data-sum]').each(function () { var k = $(this).attr('data-sum'); if (k in t) $(this).text(t[k]); });

		// 프로모션 코드 상태
		var $in = $('#promo_code');
		$('.promoBx').toggleClass('is-done', !!pr);
		$('.promoBx-done').prop('hidden', !pr);
		$('.promoBx-btn').prop('disabled', !!pr);
		if (pr) $in.val(minus(s.promo) + '원 할인').prop('readonly', true);
		else if ($in.prop('readonly')) $in.val('').prop('readonly', false);
		$('.promoBx .del').prop('hidden', !!pr || !$in.val());
		drawPanel();
	}

	/* ---------- 장바구니 동작 ---------- */
	function key(el) { return $(el).closest('.pay-opt').attr('data-k'); }
	function setQty(k, n) {
		var it = C.item(k);
		if (!it) return;
		C.change(function () { it.qty = Math.max(1, Math.min(n || 1, it.stock)); });
	}
	$list.on('click', '.minus, .plus', function () { setQty(key(this), C.item(key(this)).qty + ($(this).hasClass('plus') ? 1 : -1)); });
	$list.on('change', '.qty .input', function () { setQty(key(this), parseInt(this.value, 10)); });
	$list.on('change', '.chk input', function () { var it = C.item(key(this)), v = this.checked; C.change(function () { it.on = v; }); });
	$list.on('click', '.pay-opt__del button', function () { var k = key(this); C.change(function (d) { d.items = d.items.filter(function (i) { return i.k !== k; }); }); });
	$list.on('click', '.pay-btm-cost__tog', function () { var p = $(this).closest('.pay-btm-cost').attr('data-p'); opened[p] = !opened[p]; draw(); });
	$('#cart_all').on('change', function () { var v = this.checked; C.change(function (d) { d.items.forEach(function (i) { if (i.state === 'on') i.on = v; }); }); });
	$('.cart-del-on').on('click', function () { C.change(function (d) { d.items = d.items.filter(function (i) { return !on(i); }); }); });
	$('.cart-del-out').on('click', function () { C.change(function (d) { d.items = d.items.filter(function (i) { return i.state === 'on'; }); }); });

	/* ---------- 프로모션 코드 : 실패하면 알림창 (Figma 메모 "적용 실패 시 Alert 노출", 알림창 디자인은 없어 브라우저 기본 창) ---------- */
	function applyPromo() {
		var code = $.trim($('#promo_code').val()).toUpperCase();
		if (!code) { alert('프로모션 코드를 입력해 주세요.'); return; }
		if (!P.promos[code]) { alert('사용할 수 없는 프로모션 코드입니다.'); return; }
		C.change(function (d) { d.promo = code; });
	}
	$('.promoBx-btn').on('click', applyPromo);
	$('#promo_code').on('input', function () { $('.promoBx .del').prop('hidden', !this.value); })
		.on('keydown', function (e) { if (e.key === 'Enter' && !this.readOnly) applyPromo(); });
	$('.promoBx .del').on('click', function () { $('#promo_code').val('').trigger('input').trigger('focus'); });
	$('.promoBx-done__del').on('click', function () { C.change(function (d) { d.promo = ''; }); $('#promo_code').trigger('focus'); });

	/* ---------- 옵션변경 팝업 ---------- */
	var cur = null; // 지금 바꾸는 장바구니 항목
	function pickedOpt() { return $('#lyr_odr_option .opt-slt:not([data-more]) .opt-slt__val').map(function () { return $(this).text(); }).get(); }
	$('#lyr_odr_option').on('lyr:open', function (e, btn) {
		cur = C.item(key(btn));
		if (!cur) return;
		var p = P.find(cur.pid), $l = $(this);
		$l.find('.gdImg img').attr('src', p.src);
		$l.find('.gdsTitle-brd').text(p.brand);
		$l.find('.gdsTitle-title').text(p.name);
		$l.find('.opt-slt-group').toggleClass('tp-set', p.type === 'set').empty().append((p.opts || []).map(function (o, i) {
			var $s = tpl('tpl_opt_slt', { set: p.type === 'set', name: o.name, val: cur.opt[i] });
			$s.find('.opt-slt__btn').attr('aria-controls', 'opt_list' + i);
			$s.find('.opt-slt__list').attr({ id: 'opt_list' + i, 'aria-label': o.name }).append(o.vals.map(function (v) {
				var $li;
				if (v.src) {
					$li = tpl('tpl_opt_gds', { brand: p.brand, title: v.title + ' ' + v.v, price: won(v.price) + '원', etc: v.out ? '품절' : v.etc });
					$li.find('img').attr('src', v.src);
				} else {
					$li = $('<li role="option">').append($('<span class="name">').text(v.v + (v.out ? '(품절)' : '')));
					if (v.etc) $li.append($('<span class="etc">').text(v.etc));
					if (v.out) $li.append('<button type="button" class="etc-btn" aria-haspopup="dialog">재입고알림</button>');
				}
				return $li.attr({ 'data-v': v.v, 'aria-selected': v.v === cur.opt[i], 'aria-disabled': v.out ? 'true' : null });
			}));
			return $s;
		}));
		// 사은품, 포장지 : 담긴 상품에 있을 때만
		$.each({ gift: '사은품', wrap: '포장지' }, function (m, label) {
			if (!cur[m]) return;
			var list = p.picks[m].slice(), id = 'opt_list_' + m;
			if (!list.some(function (o) { return o.v === cur[m]; })) list.unshift({ v: cur[m], name: cur[m], opt: '', src: list[0].src });
			var $s = tpl('tpl_opt_slt', { set: true, name: label, val: cur[m] }).addClass('tp-img').attr('data-more', m);
			$s.find('.opt-slt__btn').attr('aria-controls', id);
			$s.find('.opt-slt__list').attr({ id: id, 'aria-label': label }).append(list.map(function (o) {
				var $li = tpl('tpl_opt_img', o).attr({ 'data-v': o.v, 'aria-selected': o.v === cur[m], 'aria-disabled': o.out ? 'true' : null });
				$li.find('img').attr('src', o.src);
				return $li;
			}));
			$l.find('.opt-slt-group').append($s);
		});
	}).on('click', '.opt-apply', function () {
		var opt = pickedOpt(), more = {}, k = cur.k;
		$('#lyr_odr_option .opt-slt[data-more]').each(function () { more[$(this).attr('data-more')] = $(this).find('.opt-slt__val').text(); });
		window.pvLyr.close($('#lyr_odr_option'));
		C.setOpt(k, opt, more);
	}).on('click', '.etc-btn', function () {
		var i = $(this).closest('.opt-slt').index(), opt = pickedOpt();
		opt[i] = $(this).closest('li').attr('data-v');
		var btn = $('.pay-opt[data-k="' + cur.k + '"] [data-owns="lyr_odr_option"]')[0];
		window.pvLyr.close($('#lyr_odr_option'));
		window.pvLyr.open('lyr_odr_restock', btn);
		$('.rst-gds__opt').text(opt.join(' / '));
	});

	/* ---------- 쿠폰받기 팝업 : 받은 쿠폰은 그 상품의 할인에 바로 적용된다 ---------- */
	var cpnPid = null, cpnNew = false;
	function drawCpn() {
		$('#lyr_odr_coupon [data-cpn]').each(function () {
			var $c = $(this), done = hasCpn(cpnPid, $c.attr('data-cpn'));
			$c.toggleClass('is-done', done).find('.cpn-item__down').prop('disabled', done)
				.html(done ? '<span>받기<br>완료</span>' : '<span>다운받기</span><span class="ir"></span>').find('.ir').text($c.find('.cpn-item__name').text());
		});
	}
	function getCpn(list) {
		if (!list.length) return;
		cpnNew = opened[cpnPid] = true; // 할인 줄이 보이게 주문금액을 펼친다
		C.change(function (d) { d.cpn = d.cpn || {}; d.cpn[cpnPid] = (d.cpn[cpnPid] || []).concat(list); });
		drawCpn();
		$('#lyr_odr_coupon .layer-close').trigger('focus');
	}
	$('#lyr_odr_coupon').on('lyr:open', function (e, btn) {
		cpnPid = $(btn).closest('li').find('.pay-btm-cost').attr('data-p');
		cpnNew = false;
		drawCpn();
	}).on('click', '.cpn-item__down', function () { getCpn([$(this).closest('[data-cpn]').attr('data-cpn')]); })
		.on('click', '.cpn-all', function () { getCpn($('#lyr_odr_coupon [data-cpn]:not(.is-done)').map(function () { return $(this).attr('data-cpn'); }).get()); })
		.on('lyr:close', function () { // 목록을 다시 그려서 연 버튼이 새로 생겼으므로 그 버튼으로 돌아간다
			if (!cpnNew) return;
			flash(cpnPid);
			flashEl(cpnPid).find('.gds-cpn')[0].focus({ preventScroll: true });
		});

	/* ---------- 재입고 알림신청 팝업 ---------- */
	$('#lyr_odr_restock').on('lyr:open', function (e, btn) {
		var it = C.item(key(btn));
		if (!it) return;
		$('.rst-gds__tit').text(P.find(it.pid).name);
		$('.rst-gds__opt').text(optText(P.find(it.pid), it));
	});

	/* ==========================================================================
	   케이스 확인 패널
	   ========================================================================== */
	var $panel = $('<div class="pvc">' +
		'<button type="button" class="pvc-open" aria-expanded="false" aria-controls="pvc_box">케이스 확인</button>' +
		'<div class="pvc-box" id="pvc_box" role="region" aria-label="장바구니 케이스 확인 (미리보기 전용)" hidden>' +
			'<div class="pvc-hd"><b>케이스 확인</b><span>미리보기 전용</span><button type="button" class="pvc-close" aria-label="닫기">×</button></div>' +
			'<div class="pvc-cont">' +
				'<section class="pvc-grp"><div class="pvc-tit"><b>상품 담기</b></div><div class="pvc-add" data-cat=""></div></section>' +
				'<section class="pvc-grp"><div class="pvc-tit"><b>가격 표기</b></div><div class="pvc-add" data-cat="price"><button type="button" data-add="single">할인 없음</button><button type="button" data-add="set">세트가</button></div></section>' +
				'<section class="pvc-grp"><div class="pvc-tit"><b>배송비</b></div><div class="pvc-add" data-cat="ship"></div></section>' +
				'<section class="pvc-grp"><div class="pvc-tit"><b>옵션 변경 팝업 바로 열기</b></div><div class="pvc-btns"><button type="button" data-optlyr="option">옵션</button><button type="button" data-optlyr="set">세트상품</button><button type="button" data-optlyr="optGift">사은품</button><button type="button" data-optlyr="optWrap">포장지</button></div></section>' +
				'<section class="pvc-grp"><div class="pvc-tit"><b>장바구니 전체</b></div><div class="pvc-btns"><button type="button" data-act="all">모든 케이스 담기</button><button type="button" data-act="empty">비우기</button><button type="button" data-act="reset">처음으로</button></div></section>' +
				'<section class="pvc-grp"><div class="pvc-row"><b>로그인</b><span class="pvc-seg"><button type="button" data-login="0">로그인 전</button><button type="button" data-login="1">로그인 후</button></span></div>' +
				'<div class="pvc-row"><b>프로모션 코드</b><span class="pvc-seg"><button type="button" data-promo="0">없음</button><button type="button" data-promo="1">사용</button></span></div>' +
				'<div class="pvc-row"><b>받은 쿠폰</b><span class="pvc-seg"><button type="button" data-cpn-all="0">없음</button><button type="button" data-cpn-all="1">적용</button></span></div>' +
				'<p class="pvc-tip pvc-tip--cpn">20% 쿠폰 : 상품금액 2만원 이상, 최대 20,000원. 상품의 쿠폰받기로도 하나씩 적용됩니다. 품절·일시품절은 살 수 없어 할인 0원으로 나옵니다.</p>' +
				'<p class="pvc-tip pvc-tip--promo">예시 코드 : <b>FLASH15</b> (다른 값은 실패 알림)</p></section>' +
				'<section class="pvc-grp"><div class="pvc-tit"><b>담긴 상품 상태 바꾸기</b></div><ul class="pvc-list"></ul></section>' +
			'</div></div></div>').appendTo('body');
	P.list.forEach(function (p) { $('<button type="button">').text(p.label).attr('data-add', p.id).appendTo($panel.find('.pvc-add[data-cat="' + (p.cat || '') + '"]')); });
	var MORE = { engrave: ['각인', '각인메세지와 폰트를 이렇게 적어서 기록됩니다.'], gift: ['사은품'], wrap: ['포장지'] };

	function drawPanel() {
		if (!$panel || $panel.find('.pvc-box').prop('hidden')) return;
		var d = C.data(), fid = $(document.activeElement).attr('data-fid');
		$panel.find('[data-login]').each(function () { $(this).attr('aria-pressed', (this.dataset.login === '1') === !!d.login); });
		$panel.find('[data-promo]').each(function () { $(this).attr('aria-pressed', (this.dataset.promo === '1') === !!d.promoBox); });
		var cpnOn = !!d.cpnAll || !$.isEmptyObject(d.cpn || {});
		$panel.find('[data-cpn-all]').each(function () { $(this).attr('aria-pressed', (this.dataset.cpnAll === '1') === cpnOn); });
		$panel.find('.pvc-tip--cpn').prop('hidden', !cpnOn);
		$panel.find('.pvc-tip--promo').prop('hidden', !d.promoBox);
		var $ul = $panel.find('.pvc-list').empty();
		if (!d.items.length) $ul.append('<li class="none">담긴 상품이 없습니다.</li>');
		d.items.forEach(function (it) {
			var p = P.find(it.pid), v = it.state !== 'on' ? it.state : it.stock < P.low ? 'low' : 'on';
			var $li = $('<li>').attr('data-k', it.k).append($('<p>').text(p.type === 'single' ? p.label : p.label + ' · ' + optText(p, it)));
			var $s = $('<select>').attr({ 'data-fid': it.k + 's', 'aria-label': p.label + ' 재고 상태' });
			[['on', '판매중'], ['low', '3개 남음'], ['temp', '일시품절'], ['out', '품절']].forEach(function (o) { $('<option>').val(o[0]).text(o[1]).appendTo($s); });
			var $c = $('<div>').append($s.val(v));
			$.each(MORE, function (m, t) {
				$('<label>').append($('<input type="checkbox">').attr({ 'data-more': m, 'data-fid': it.k + m }).prop('checked', !!it[m]), t[0]).appendTo($c);
			});
			$ul.append($li.append($c));
		});
		if (fid) $panel.find('[data-fid="' + fid + '"]').trigger('focus');
	}
	function toggle(open) {
		$panel.find('.pvc-box').prop('hidden', !open);
		$panel.find('.pvc-open').attr('aria-expanded', open).prop('hidden', open);
		place();
		if (open) { drawPanel(); place(); $panel.find('.pvc-close').trigger('focus'); } else $panel.find('.pvc-open').trigger('focus');
	}

	/* 끌어서 옮기기 : 닫혔을 때는 버튼, 열렸을 때는 제목 줄을 잡는다. 옮긴 자리는 이 브라우저에 기억 (std-case-pos)
	   제목 줄을 두 번 누르면 처음 자리로 */
	var POS = 'std-case-pos', pos = null, drag = null, moved = false;
	try { pos = JSON.parse(localStorage.getItem(POS)); } catch (e) {}
	if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) pos = null;
	function place() { // 화면 밖으로 나가지 않게 (pos 는 그대로 두고 보이는 자리만 맞춤)
		var el = $panel[0];
		if (!pos) { el.style.cssText = ''; return; }
		var W = document.documentElement.clientWidth, H = window.innerHeight;
		el.style.right = el.style.bottom = 'auto';
		el.style.left = el.style.top = '0px'; // 너비를 제대로 재기 위해
		el.style.left = Math.max(8, Math.min(pos.x, W - el.offsetWidth - 8)) + 'px';
		el.style.top = Math.max(8, Math.min(pos.y, H - el.offsetHeight - 8)) + 'px';
	}
	$panel.on('pointerdown', '.pvc-open, .pvc-hd', function (e) {
		if (e.button || $(e.target).closest('.pvc-close').length) return;
		var b = $panel[0].getBoundingClientRect();
		drag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: b.left, t: b.top };
		moved = false;
	});
	$(document).on('pointermove', function (e) {
		if (!drag || e.pointerId !== drag.id) return;
		var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
		if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return; // 살짝 흔들린 것은 누르기로 본다
		moved = true;
		$panel.addClass('is-drag');
		pos = { x: drag.l + dx, y: drag.t + dy };
		place();
	}).on('pointerup pointercancel', function (e) {
		if (!drag || e.pointerId !== drag.id) return;
		drag = null;
		$panel.removeClass('is-drag');
		if (!moved) return;
		var b = $panel[0].getBoundingClientRect();
		pos = { x: b.left, y: b.top };
		try { localStorage.setItem(POS, JSON.stringify(pos)); } catch (err) {}
		setTimeout(function () { moved = false; }, 0); // 끌고 난 뒤 따라오는 click 은 무시
	});
	$(window).on('resize', place);
	$panel.on('dblclick', '.pvc-hd', function (e) {
		if ($(e.target).closest('.pvc-close').length) return;
		pos = null;
		try { localStorage.removeItem(POS); } catch (err) {}
		place();
	});
	place();

	$panel.on('click', '.pvc-open', function () { if (!moved) toggle(true); })
		.on('click', '.pvc-close', function () { toggle(false); })
		.on('click', '[data-login]', function () { var v = this.dataset.login === '1'; C.change(function (d) { d.login = v; }); })
		.on('click', '[data-promo]', function () { var v = this.dataset.promo === '1'; C.change(function (d) { d.promoBox = v; if (!v) d.promo = ''; }); if (v) flash('promo'); })
		.on('click', '[data-cpn-all]', function () {
			var v = this.dataset.cpnAll === '1', d = C.data();
			d.items.forEach(function (i) { opened[i.pid] = true; }); // 할인 줄이 있고 없는 것이 보이게 펼친다
			C.change(function (d) { d.cpnAll = v; if (!v) d.cpn = {}; });
			if (v && d.items.length) flash(d.items[0].pid);
		})
		.on('click', '[data-add]', function () { if (P.find(this.dataset.add).cat === 'ship' || C.data().cpnAll) opened[this.dataset.add] = true; C.add(this.dataset.add); flash(this.dataset.add); })
		.on('click', '[data-optlyr]', function () { // 담겨 있지 않으면 담고, 그 상품의 옵션 변경 팝업을 연다
			var id = this.dataset.optlyr;
			function has() { return C.data().items.filter(function (i) { return i.pid === id; })[0]; }
			if (!has()) C.add(id);
			toggle(false);
			window.pvLyr.open('lyr_odr_option', $('.pay-opt[data-k="' + has().k + '"] [data-owns="lyr_odr_option"]')[0]);
		})
		.on('click', '[data-act]', function () {
			var a = this.dataset.act;
			if (a === 'all') C.all(); else if (a === 'reset') C.reset(); else C.change(function (d) { d.items = []; });
		})
		.on('change', 'select', function () {
			var it = C.item($(this).closest('li').attr('data-k')), v = this.value;
			C.change(function () {
				it.state = v === 'low' ? 'on' : v;
				it.on = it.state === 'on';
				it.stock = v === 'low' ? 3 : v === 'on' ? 99 : 0;
				if (it.on) it.qty = Math.min(it.qty, it.stock);
			});
			flash(it.pid);
		})
		.on('change', '[data-more]', function () {
			var it = C.item($(this).closest('li').attr('data-k')), m = this.dataset.more, v = this.checked;
			C.change(function () { var p = P.find(it.pid); it[m] = v ? p[m] || MORE[m][1] || p.picks[m][0].v : ''; });
			flash(it.pid);
		});

	C.onChange(draw);
	draw();
});
