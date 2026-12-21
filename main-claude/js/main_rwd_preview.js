/* [미리보기 전용] 실서버에 올리지 마세요.
   실서버에서는 cmUI 의 swiper(data-slider) / gtTabs(data-tabs) / wishBtns 가 이 동작을 맡습니다.
   여기서는 Swiper 라이브러리 없이 가로 스크롤로 비슷하게 움직이게만 합니다. */
$(function () {
	var isPC = function () { return window.matchMedia('(min-width:1024px)').matches; };

	/* 1. 가로 넘김 목록 : 스크롤 상자로 만든다 */
	$('.visual-banner.tp-peek .swiper-container, .visual-quick .swiper-container, .swiper.tp-peek .swiper-container, .visual-banner.expand-gds .swiper-container, .visual-shorts .swiper-container, .swiper.tp-grid-mo .swiper-container').addClass('is-scroll');
	$('.visual-quick .swiper-container, .visual-banner.expand-gds .swiper-container, .visual-shorts .swiper-container, .swiper.tp-grid-mo .swiper-container').addClass('bleed');

	function step($box) {
		var $li = $box.find('> ul > li');
		if ($li.length < 2) return $box.width();
		return $li.eq(1).position().left - $li.eq(0).position().left;
	}

	/* PC : 화면 끝까지 이어지는 슬라이드는 한 장이 왼쪽에 살짝 보이게 시작 */
	function setPeek() {
		$('.swiper.tp-peek .swiper-container').each(function () {
			this.style.scrollBehavior = 'auto';
			this.scrollLeft = isPC() ? step($(this)) : 0;
			this.style.scrollBehavior = '';
		});
	}
	setPeek();
	$(window).on('resize', function () { clearTimeout(window._pk); window._pk = setTimeout(setPeek, 200); });

	/* 제목 옆 화살표 : 같은 코너 안의 스크롤 상자를 한 칸씩 */
	$('.mnBx-cont .btn-swipe').each(function () {
		var $btns = $(this);
		var $mod = $btns.closest('.mnBx-wrap');
		$btns.on('click', 'button', function () {
			var $box = $mod.find('.is-scroll').filter(':visible').first();
			if (!$box.length) return;
			var dir = $(this).hasClass('swiper-button-prev') ? -1 : 1;
			$box[0].scrollBy({ left: dir * step($box), behavior: 'smooth' });
		});
	});

	/* 2. 메인 배너 : 자동 넘김 + 진행 막대 */
	$('.visual-banner.tp-peek').each(function () {
		var $root = $(this), box = $root.find('.swiper-container')[0];
		var $li = $root.find('.swiper-slide'), total = $li.length;
		var $bar = $root.find('.indicator-bar span'), $now = $root.find('.pg_num .now'), $auto = $root.find('.auto');
		var timer = null;
		function index() { return Math.round(box.scrollLeft / step($(box))); }
		function update() {
			var i = Math.min(index(), total - 1);
			$bar.css('transform', 'scaleX(' + ((i + 1) / total) + ')');
			$now.text(i + 1);
		}
		function go(i) {
			var max = box.scrollWidth - box.clientWidth;
			if (i < 0) i = total - 1;
			var left = i * step($(box));
			if (left > max + 2) { left = 0; }
			box.scrollTo({ left: left, behavior: 'smooth' });
		}
		function next() {
			var max = box.scrollWidth - box.clientWidth;
			if (box.scrollLeft >= max - 2) go(0); else go(index() + 1);
		}
		function play() { stop(); timer = setInterval(next, 3000); $auto.removeClass('paused'); }
		function stop() { clearInterval(timer); timer = null; }
		$(box).on('scroll', update);
		$root.find('.swiper-button-prev').on('click', function () { go(index() - 1); });
		$root.find('.swiper-button-next').on('click', next);
		$auto.find('.stop').on('click', function () { stop(); $auto.addClass('paused'); $auto.find('.play').focus(); });
		$auto.find('.play').on('click', function () { play(); $auto.find('.stop').focus(); });
		update(); play();
	});

	/* 3. 띠배너 : 한 장씩 자동 넘김 */
	$('.visual-band').each(function () {
		var $root = $(this), $ul = $root.find('.swiper-container > ul'), $li = $ul.children(), total = $li.length;
		var $auto = $root.find('.auto'), $dots = $root.find('.indicator-dot span'), cur = 0, timer = null;
		function go(i) {
			cur = (i + total) % total;
			$ul.css('transform', 'translateX(' + (-100 * cur) + '%)');
			$root.find('.pg_num .now').text(cur + 1);
			$dots.removeClass('on').eq(cur).addClass('on');
			$root.find('.swiper').toggleClass('is-dark', $li.eq(cur).find('.visual-txt').attr('data-color') === 'white');
		}
		function play() { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 3000); $auto.removeClass('paused'); }
		$auto.find('.stop').on('click', function () { clearInterval(timer); $auto.addClass('paused'); });
		$auto.find('.play').on('click', play);
		go(0); play();
	});

	/* 4. 탭 : 선택 표시 + 패널 전환 (빈 패널은 첫 번째 패널 내용을 복사해 보여 줌) */
	$('.mnTabs').on('click', '[role=tab]', function () {
		var $tab = $(this), $tabs = $tab.closest('.mnTabs');
		var $wrap = $tabs.parent();
		$tabs.find('[role=tab]').attr('aria-selected', 'false');
		$tab.attr('aria-selected', 'true');
		var $panels = $wrap.children('.mnPannel');
		var $target = $('#' + $tab.attr('aria-controls'));
		if (!$target.children().length) $target.html($panels.eq(0).html());
		$panels.removeClass('active-pannel');
		$target.addClass('active-pannel');
		setPeek();
	});

	/* 5. 찜 버튼 : 눌림 상태만 바꿈 (켜진 모양은 시안에 없음) */
	$(document).on('click', '.sp-wish', function () {
		var on = $(this).attr('aria-pressed') !== 'true';
		$(this).attr({ 'aria-pressed': String(on), 'aria-label': on ? '좋아요 취소' : '좋아요 추가' });
	});

	/* 6. 모바일 푸터 정보 펼침 */
	$('.mo-foot__btn').on('click', function () {
		var open = $(this).attr('aria-expanded') !== 'true';
		$(this).attr('aria-expanded', String(open));
		$('#' + $(this).attr('aria-controls')).toggle(open);
	});

	/* 7. 공통 설정 전환 버튼 (cart_preview.js 와 같음) */
	var $wrap = $('.wrap');
	var groups = [
		{ cls: 'std-round', label: '모서리', off: '사각', on: '라운드' },
		{ cls: 'std-rectangle', label: '썸네일 비율', off: '1:1', on: '3:4' },
		{ cls: 'std-dim', label: '썸네일 박스', off: '끔', on: '켬' }
	];
	var $panel = $('<div class="pv-switch"></div>');
	$.each(groups, function (i, g) {
		var $box = $('<div class="pv-switch__row" role="group"></div>').attr('aria-label', g.label + ' 미리보기');
		$('<span></span>').text(g.label).appendTo($box);
		var $off = $('<button type="button"></button>').text(g.off).appendTo($box);
		var $on = $('<button type="button"></button>').text(g.on).appendTo($box);
		function set(isOn) {
			$wrap.toggleClass(g.cls, isOn);
			$on.attr('aria-pressed', String(isOn));
			$off.attr('aria-pressed', String(!isOn));
			setPeek();
		}
		// 누른 값은 브라우저에 기억되어 장바구니 등 다른 페이지에도 적용된다 (common-claude/js/pv_point.js 의 pvSetting)
		function save(isOn) { if (window.pvSetting) pvSetting.set(g.cls, isOn); else set(isOn); }
		$off.on('click', function () { save(false); });
		$on.on('click', function () { save(true); });
		if (window.pvSetting) pvSetting.onChange(function () { set($wrap.hasClass(g.cls)); });
		// 한 번도 고른 적 없으면 메인 기본값(시안 기준)을 저장해 다른 페이지도 메인과 같게 보이게 한다
		if (window.pvSetting && !pvSetting.has(g.cls)) pvSetting.set(g.cls, $wrap.hasClass(g.cls));
		set($wrap.hasClass(g.cls));
		$panel.append($box);
	});
	// 브랜드 컬러 12가지 : 고른 색은 브라우저에 기억되어 장바구니 등 다른 페이지에도 적용된다 (common-claude/js/pv_point.js)
	if (window.pvPoint) {
		var $color = $('<div class="pv-switch__row pv-switch__row--color" role="group" aria-label="브랜드 컬러 미리보기"></div>');
		$('<span></span>').text('브랜드 컬러').appendTo($color);
		var $chips = $('<div class="pv-color"></div>').appendTo($color);
		$.each(pvPoint.list, function (i, c) {
			$('<button type="button" class="pv-color__chip"></button>')
				.attr({ 'data-point': c.id, 'aria-label': c.name + ' ' + c.color, title: c.name })
				.css('background-color', c.color)
				.on('click', function () { pvPoint.set(c.id); })
				.appendTo($chips);
		});
		function mark(id) {
			$chips.children().each(function () { $(this).attr('aria-pressed', String($(this).attr('data-point') === id)); });
		}
		pvPoint.onChange(mark);
		mark(pvPoint.get());
		$panel.append($color);
	}
	$('body').append($panel);
});
