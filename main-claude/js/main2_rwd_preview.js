/* [미리보기 전용] 실서버에 올리지 마세요.
   실서버에서는 cmUI 의 swiper(data-slider) / gtTabs(data-tabs) / wishBtns 와 공통 헤더 JS 가 이 동작을 맡습니다.
   여기서는 Swiper 라이브러리 없이 가로 스크롤로 비슷하게 움직이게만 합니다. */
$(function () {
	var isPC = function () { return window.matchMedia('(min-width:1024px)').matches; };
	var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* 1. 가로 넘김 목록 : 스크롤 상자로 만든다 (띠배너 제외) */
	function markBoxes() {
		$('.tp-mall .swiper-container').not('.visual-band .swiper-container').addClass('is-scroll').not('.tp-peek .swiper-container').addClass('bleed');
	}
	markBoxes();
	$(document).on('ced:change', markBoxes); // 수정 도구가 코너를 바꿔 넣은 뒤에도 모양 유지
	// 수정 도구로 고르는 중에는 자동 넘김을 쉰다 (고르려는 요소가 움직이지 않게)
	function editing() { return document.documentElement.classList.contains('ced-on'); }

	function jump(box, left) { box.style.scrollBehavior = 'auto'; box.scrollLeft = left; box.style.scrollBehavior = ''; }
	// 한 번에 넘어가는 거리와 쪽 수
	function pages(box) {
		var li = box.firstElementChild.children, a = li[0], b = a, i;
		for (i = 1; i < li.length; i++) { if (li[i].offsetWidth && li[i].offsetLeft > a.offsetLeft) { b = li[i]; break; } }
		var one = b.offsetLeft - a.offsetLeft, max = box.scrollWidth - box.clientWidth;
		if (!one || max < 2) return { step: box.clientWidth, count: 1 };
		var cs = getComputedStyle(box), view = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
		var step = one * Math.max(1, Math.floor((view + (one - a.offsetWidth) + 2) / one));
		return { step: step, count: Math.max(1, Math.round(max / step) + 1) };
	}
	function pager(box) {
		var p = pages(box), max = box.scrollWidth - box.clientWidth;
		p.now = box.scrollLeft >= max - 2 && max > 2 ? p.count - 1 : Math.min(p.count - 1, Math.round(box.scrollLeft / p.step));
		return p;
	}
	function goPage(box, i) { box.scrollTo({ left: i * pages(box).step, behavior: 'smooth' }); }

	/* 2. 코너별 : 화살표, 점 표시, 자동 넘김 */
	$('.tp-mall .mnBx-cont .mnBx-wrap').each(function () {
		var $mod = $(this), box = $mod.find('.is-scroll').not('.tp-peek .is-scroll, .visual-quick .is-scroll')[0];
		if (!box || $(box).closest('.tp-deal').length) return; // 오늘만 이 가격은 아래 2-1
		var $prev = $mod.find('.swiper-button-prev'), $next = $mod.find('.swiper-button-next');
		var $dots = $mod.find('.tp-dots .indicator-dot'), $auto = $mod.find('.tp-dots .auto'), timer = null;
		function draw() {
			var p = pager(box);
			if ($dots.children().length !== p.count) $dots.html(new Array(p.count + 1).join('<span></span>'));
			$dots.children().removeClass('on').eq(p.now).addClass('on');
			$prev.prop('disabled', p.now === 0);
			$next.prop('disabled', p.now >= p.count - 1);
		}
		$prev.on('click', function () { goPage(box, pager(box).now - 1); });
		$next.on('click', function () { goPage(box, pager(box).now + 1); });
		$(box).on('scroll', draw);
		$(window).on('resize', draw);
		if ($auto.length) {
			var play = function () { clearInterval(timer); $auto.removeClass('paused'); timer = setInterval(function () { if (isPC() || editing()) return; var p = pager(box); goPage(box, (p.now + 1) % p.count); }, 3000); };
			var stop = function () { clearInterval(timer); $auto.addClass('paused'); };
			$auto.find('.stop').on('click', function () { stop(); $auto.find('.play').focus(); });
			$auto.find('.play').on('click', function () { play(); $auto.find('.stop').focus(); });
			if (noMotion) stop(); else play();
		}
		draw();
	});

	/* 2-1. 오늘만 이 가격 : 끝없이 돌기 (실서버는 data-slider 의 loop) - 앞뒤에 복사본을 붙이고 항상 가운데 묶음으로 돌아온다 */
	$('.tp-mall .swiper.tp-deal').each(function () {
		var $mod = $(this).closest('.mnBx-wrap'), box = $(this).find('.swiper-container')[0], $ul = $(box).children('ul'), $li = $ul.children(), total = $li.length;
		var $dots = $mod.find('.tp-dots .indicator-dot'), $auto = $mod.find('.tp-dots .auto'), cur = 0, last = 0, timer = null, settle = null;
		$li.each(function (i) { $(this).attr('data-loop', i); });
		var copy = function () { return $li.clone().attr('aria-hidden', 'true').find('a, button').attr('tabindex', '-1').end(); };
		$ul.prepend(copy()).append(copy());
		// one : 한 묶음(원본 전체)의 폭, step : 한 번에 넘어가는 폭, count : 한 묶음의 쪽 수
		function size() { var $all = $ul.children(), one = $all[total].offsetLeft - $all[0].offsetLeft, step = pages(box).step; return { one: one, step: step, count: Math.max(1, Math.round(one / step) || 1) }; }
		function draw() {
			var z = size(), now = Math.round(box.scrollLeft / z.step) % z.count;
			if ($dots.children().length !== z.count) $dots.html(new Array(z.count + 1).join('<span></span>'));
			$dots.children().removeClass('on').eq(now).addClass('on');
		}
		function middle(z) { // 복사본 자리에 있으면 똑같이 생긴 가운데 묶음으로 옮긴다
			var move = cur >= z.count * 2 ? -1 : cur < z.count ? 1 : 0;
			if (move) { cur += move * z.count; jump(box, box.scrollLeft + move * z.one); }
		}
		function go(dir) { var z = size(); cur += dir; middle(z); box.scrollTo({ left: cur * z.step, behavior: noMotion ? 'auto' : 'smooth' }); }
		function reset() { var z = size(); if (last !== z.count) { last = z.count; cur = z.count; } jump(box, cur * z.step); draw(); }
		$(box).on('scroll', function () {
			draw(); clearTimeout(settle);
			settle = setTimeout(function () { var z = size(); cur = Math.round(box.scrollLeft / z.step); middle(z); }, 140);
		});
		$(window).on('resize', reset);
		$mod.find('.swiper-button-prev').on('click', function () { go(-1); });
		$mod.find('.swiper-button-next').on('click', function () { go(1); });
		function play() { clearInterval(timer); $auto.removeClass('paused'); timer = setInterval(function () { if (!isPC() && !editing()) go(1); }, 3000); }
		function stop() { clearInterval(timer); $auto.addClass('paused'); }
		$auto.find('.stop').on('click', function () { stop(); $auto.find('.play').focus(); });
		$auto.find('.play').on('click', function () { play(); $auto.find('.stop').focus(); });
		reset(); if (noMotion) stop(); else play();
	});

	/* 3. 메인 배너 : 가운데 정렬 + 끝없이 돌기 (앞뒤에 복사본을 붙인다) */
	$('.visual-banner.tp-slim').each(function () {
		var $root = $(this), box = $root.find('.swiper-container')[0], $ul = $(box).children('ul'), $li = $ul.children(), total = $li.length;
		$li.each(function (i) { $(this).attr('data-loop', i); });
		var copy = function () { return $li.clone().attr('aria-hidden', 'true').find('a').attr('tabindex', '-1').end(); };
		$ul.prepend(copy()).append(copy());
		var $bar = $root.find('.indicator-bar span'), $now = $root.find('.pg_num .now'), $auto = $root.find('.auto');
		var cur = total + 2, timer = null, settle = null;
		$root.find('.pg_num .total').text(total);
		function left(i) { var $all = $ul.children(), el = $all[i]; return el.offsetLeft - $all[0].offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2; }
		function near() { var $all = $ul.children(), step = $all[1].offsetLeft - $all[0].offsetLeft; return Math.round((box.scrollLeft - left(0)) / step); }
		function draw() { var i = ((cur % total) + total) % total; $bar.css('transform', 'scaleX(' + ((i + 1) / total) + ')'); $now.text(i + 1); }
		function go(i) { cur = i; draw(); box.scrollTo({ left: left(i), behavior: 'smooth' }); }
		$(box).on('scroll', function () {
			clearTimeout(settle);
			settle = setTimeout(function () {
				cur = near();
				if (cur < total) cur += total; else if (cur >= total * 2) cur -= total;
				if (Math.abs(box.scrollLeft - left(cur)) > 1) jump(box, left(cur));
				draw();
			}, 140);
		});
		$(window).on('resize', function () { jump(box, left(cur)); });
		function play() { clearInterval(timer); $auto.removeClass('paused'); timer = setInterval(function () { if (!editing()) go(cur + 1); }, 3000); }
		function stop() { clearInterval(timer); $auto.addClass('paused'); }
		$root.find('.swiper-button-prev').on('click', function () { go(cur - 1); });
		$root.find('.swiper-button-next').on('click', function () { go(cur + 1); });
		$auto.find('.stop').on('click', function () { stop(); $auto.find('.play').focus(); });
		$auto.find('.play').on('click', function () { play(); $auto.find('.stop').focus(); });
		jump(box, left(cur)); draw();
		if (noMotion) stop(); else play();
	});

	/* 4. 띠배너 : 한 장씩 자동 넘김 */
	$('.visual-band').each(function () {
		var $root = $(this), $ul = $root.find('.swiper-container > ul'), $li = $ul.children(), total = $li.length;
		var $auto = $root.find('.auto'), $dots = $root.find('.indicator-dot span'), cur = 0, timer = null;
		function go(i) {
			cur = (i + total) % total;
			$ul.css('transform', 'translateX(' + (-100 * cur) + '%)');
			$root.find('.pg_num .now').text(cur + 1);
			$dots.removeClass('on').eq(cur).addClass('on');
		}
		function play() { clearInterval(timer); timer = setInterval(function () { if (!editing()) go(cur + 1); }, 3000); $auto.removeClass('paused'); }
		function stop() { clearInterval(timer); $auto.addClass('paused'); }
		$auto.find('.stop').on('click', stop);
		$auto.find('.play').on('click', play);
		go(0); if (noMotion) stop(); else play();
	});

	/* 5. 탭 (빈 패널은 첫 번째 패널 내용을 복사해 보여 줌) */
	$('.mnTabs').on('click', '[role=tab]', function () {
		var $tab = $(this), $tabs = $tab.closest('.mnTabs'), $panels = $tabs.parent().children('.mnPannel');
		$tabs.find('[role=tab]').attr('aria-selected', 'false');
		$tab.attr('aria-selected', 'true');
		var $target = $('#' + $tab.attr('aria-controls'));
		if (!$target.children().length) $target.html($panels.eq(0).html());
		$panels.removeClass('active-pannel');
		$target.addClass('active-pannel');
	});

	/* 6. 건강 세트 : PC 는 항상 하나 열림, 태블릿·모바일은 다시 누르면 닫힘 */
	$('.mnAccor').each(function () {
		var $root = $(this), $li = $root.find('> ul > li'), html = $li.filter('.on').find('.mnAccor-cont').html();
		function open($t) {
			$li.not($t).removeClass('on').children('.mnAccor-btn').attr('aria-expanded', 'false');
			var $c = $t.find('.mnAccor-cont');
			if (!$c.children().length) $c.html(html);
			$t.addClass('on').children('.mnAccor-btn').attr('aria-expanded', 'true');
		}
		$root.on('click', '.mnAccor-btn', function () {
			var $t = $(this).parent();
			if ($t.hasClass('on') && !isPC()) $t.removeClass('on').children('.mnAccor-btn').attr('aria-expanded', 'false');
			else open($t);
		});
		$(window).on('resize', function () { if (isPC() && !$li.filter('.on').length) open($li.eq(0)); });
	});

	/* 7. 찜 / 남은 시간 / 모바일 푸터 */
	$(document).on('click', '.sp-wish', function () {
		var on = $(this).attr('aria-pressed') !== 'true';
		var $loop = $(this).closest('[data-loop]'); // 무한 루프 복사본도 같이 켜고 끈다
		var $same = $loop.length ? $loop.siblings('[data-loop="' + $loop.attr('data-loop') + '"]').find('.sp-wish') : $();
		$(this).add($same).attr({ 'aria-pressed': String(on), 'aria-label': on ? '좋아요 취소' : '좋아요 추가' });
	});
	var start = Date.now();
	setInterval(function () {
		var gone = Math.floor((Date.now() - start) / 1000);
		$('[data-time]').each(function () {
			var s = Math.max(0, this.getAttribute('data-time') - gone);
			this.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(function (v) { return (v < 10 ? '0' : '') + v; }).join(':');
		});
	}, 1000);
	$('.mo-foot__btn').on('click', function () {
		var open = $(this).attr('aria-expanded') !== 'true';
		$(this).attr('aria-expanded', String(open));
		$('#' + $(this).attr('aria-controls')).toggle(open);
	});
	$('.js-top').on('click', function () { window.scrollTo({ top: 0, behavior: noMotion ? 'auto' : 'smooth' }); });

	/* 8. 헤더 : 내리면 떠 있는 상자로, 전체 카테고리, 검색 */
	var $hd = $('.hd2'), $mega = $('.hd-mega'), $sch = $('.hd-search');
	function sticky() { $hd.toggleClass('is-sticky', isPC() && window.scrollY > 130); }
	$(window).on('scroll resize', sticky); sticky();
	function mega(on) { $mega.toggleClass('is-open', on); $('.js-mega').attr('aria-expanded', String(on)); }
	function search(on) { $sch.toggleClass('is-open', on); $('.js-search').attr('aria-expanded', String(on)); if (on) $('#hd-kwd').focus(); }
	$('.js-mega').on('click', function () { search(false); mega(!$mega.hasClass('is-open')); });
	$('.js-search').on('click', function () { mega(false); search(true); });
	var WORDS = ['가디건', '남자 가디건', '여자 가디건', '가방', '발렌시아가', '가발', '여행 가을 코디'];
	$('#hd-kwd').on('input', function () {
		var q = this.value.trim(), $auto = $('.hd-search__auto').empty();
		$sch.toggleClass('is-typing', !!q);
		if (!q) return;
		WORDS.filter(function (w) { return w.indexOf(q) > -1; }).forEach(function (w) {
			var i = w.indexOf(q);
			$('<a href="#"></a>').append(document.createTextNode(w.slice(0, i)), $('<em class="sp-tx"></em>').text(q), document.createTextNode(w.slice(i + q.length))).appendTo($('<li></li>').appendTo($auto));
		});
	});
	$('.hd-search__inp .del').on('click', function () { $('#hd-kwd').val('').trigger('input').focus(); });
	function recentNone() { $('.hd-search__recent').toggleClass('is-none', !$('.hd-search__recent li').length); }
	$('.hd-search__recent').on('click', 'li button', function (e) { e.stopPropagation(); $(this).parent().remove(); recentNone(); });
	$('.js-delall').on('click', function (e) { e.stopPropagation(); $('.hd-search__recent li').remove(); recentNone(); });

	/* 9. 최근 본 상품 */
	var $rc = $('.hd-recent'), $opener = null;
	function recent(on) { $rc.toggleClass('is-open', on); if (on) $rc.find('.js-recent-close').focus(); else if ($opener) { $opener.focus(); $opener = null; } }
	$('.js-recent').on('click', function () { $opener = $(this); mega(false); search(false); recent(true); });
	$('.js-recent-close').on('click', function () { recent(false); });
	$rc.on('click', '.del', function (e) { e.stopPropagation(); $(this).parent().remove(); $rc.toggleClass('is-none', !$rc.find('li').length); });

	$(document).on('click', function (e) {
		var $t = $(e.target);
		if (!$t.closest('.hd-mega, .js-mega').length) mega(false);
		if (!$t.closest('.hd-search, .js-search').length) search(false);
		if ($rc.hasClass('is-open') && !$t.closest('.hd-recent, .js-recent').length) recent(false);
	}).on('keydown', function (e) {
		if (e.key !== 'Escape') return;
		mega(false); search(false); if ($rc.hasClass('is-open')) recent(false);
	});
	$(document).on('click', 'a[href="#"]', function (e) { e.preventDefault(); }); // 미리보기 : 주소 없는 링크를 눌러도 맨 위로 튀지 않게

	/* 10. 공통 설정 전환 (다른 페이지와 같은 값을 쓴다 : common-claude/js/pv_point.js) */
	var $wrap = $('.wrap');
	var groups = [
		{ cls: 'std-round', label: '모서리', off: '사각', on: '라운드', base: true },
		{ cls: 'std-rectangle', label: '썸네일 비율', off: '1:1', on: '3:4', base: false },
		{ cls: 'std-dim', label: '썸네일 박스', off: '끔', on: '켬', base: true }
	];
	function setCls(cls, on) { if (window.pvSetting) pvSetting.set(cls, on); else { $wrap.toggleClass(cls, on); } marks.forEach(function (f) { f(); }); }
	var marks = [];
	var $panel = $('<div class="pv-switch"></div>'); // 화면에는 안 보이고, AI 수정 도구의 "사이트 설정"에 이 줄들이 들어간다
	$.each(groups, function (i, g) {
		var $box = $('<div class="pv-switch__row" role="group"></div>').attr('aria-label', g.label + ' 미리보기');
		$('<span></span>').text(g.label).appendTo($box);
		var $off = $('<button type="button"></button>').text(g.off).on('click', function () { setCls(g.cls, false); }).appendTo($box);
		var $on = $('<button type="button"></button>').text(g.on).on('click', function () { setCls(g.cls, true); }).appendTo($box);
		marks.push(function () { var v = $wrap.hasClass(g.cls); $on.attr('aria-pressed', String(v)); $off.attr('aria-pressed', String(!v)); });
		$panel.append($box);
	});
	if (window.pvSetting) pvSetting.onChange(function () { marks.forEach(function (f) { f(); }); });
	if (window.pvPoint) {
		var $color = $('<div class="pv-switch__row pv-switch__row--color" role="group" aria-label="브랜드 컬러 미리보기"><span>브랜드 컬러</span></div>');
		var $chips = $('<div class="pv-color"></div>').appendTo($color);
		$.each(pvPoint.list, function (i, c) {
			$('<button type="button" class="pv-color__chip"></button>').attr({ 'data-point': c.id, 'aria-label': c.name + ' ' + c.color, title: c.name }).css('background-color', c.color).on('click', function () { pvPoint.set(c.id); }).appendTo($chips);
		});
		var mark = function (id) { $chips.children().each(function () { $(this).attr('aria-pressed', String($(this).attr('data-point') === id)); }); };
		pvPoint.onChange(mark); mark(pvPoint.get());
		$panel.append($color);
	}
	$('<button type="button">시안과 같게 (라운드 · 1:1 · 막)</button>').on('click', function () { groups.forEach(function (g) { setCls(g.cls, g.base); }); }).appendTo($('<div class="pv-switch__row"></div>').appendTo($panel));
	marks.forEach(function (f) { f(); });
	$('body').append($panel);
});
