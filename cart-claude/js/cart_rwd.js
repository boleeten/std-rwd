/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요.
   실서버는 cmUI 기능을 쓴다 : 수량 setPlus/setMinus, 펼침 toggleCont, 찜 wishBtns,
   추천상품 가로 넘김 swiper(data-slider). 전체선택과 하단 고정 결제바는 개발에서 연결.
   ========================================================================== */
$(function () {
	// 수량, 전체선택, 삭제, 주문금액 펼침은 cart_rwd_case.js 에 있다 (장바구니를 데이터로 다시 그리기 때문)

	// 찜 (실서버 wishBtns)
	$('.sp-wish').on('click', function () {
		var on = $(this).attr('aria-pressed') !== 'true';
		$(this).attr({ 'aria-pressed': on, 'aria-label': on ? '좋아요 취소' : '좋아요 추가' });
	});

	// 모바일 푸터 펼침
	$('.mo-foot__btn').on('click', function () {
		var open = $(this).attr('aria-expanded') !== 'true';
		$(this).attr('aria-expanded', open);
		$('#' + $(this).attr('aria-controls')).prop('hidden', !open);
	});

	/* ----------------------------------------------------------------------
	   [신규] 팝업 4종 (미리보기용 여닫기. 실서버는 cmUI openLyr('dim', 1, this) / closeLyr)
	   ---------------------------------------------------------------------- */
	var $opener = null;
	function openLyr(id, btn) {
		var $l = $('#' + id);
		if (!$l.length) return;
		$opener = $(btn);
		$l.trigger('lyr:open', [btn]); // 팝업 내용 채우기 (cart_rwd_case.js)
		$l.addClass('is-open');
		$('html').addClass('lyr-on');
		$l.find('.layer-box_cont').scrollTop(0);
		$l.find('.layer-close, .btn').last().trigger('focus');
	}
	function closeLyr($l) {
		$l.removeClass('is-open');
		closeSlt($l.find('.opt-slt'));
		if (!$('.layer-wrap.is-open').length) $('html').removeClass('lyr-on');
		if ($opener) $opener.trigger('focus');
		$l.trigger('lyr:close');
	}
	$(document).on('click', '[data-owns]', function () { openLyr($(this).data('owns'), this); });
	$('.layer-wrap').on('click', '.layer-close, [data-lyr-close]', function () { closeLyr($(this).closest('.layer-wrap')); });
	$('.layer-wrap').on('click', function (e) { if (e.target === this) closeLyr($(this)); });
	$(document).on('keydown', function (e) {
		if (e.key !== 'Escape') return;
		var $open = $('.opt-slt__btn[aria-expanded="true"]');
		if ($open.length) { closeSlt($open.closest('.opt-slt')); $open.trigger('focus'); return; }
		var $l = $('.layer-wrap.is-open').last();
		if ($l.length) closeLyr($l);
	});

	window.pvLyr = { open: openLyr, close: closeLyr };

	// 쿠폰 다운받기와 할인 적용은 cart_rwd_case.js 에 있다

	// 옵션 선택 (실서버에 fn_listbox 가 있으면 그것을 쓴다)
	function closeSlt($s) {
		$s.find('.opt-slt__btn').attr('aria-expanded', 'false');
		$s.find('.opt-slt__list').prop('hidden', true);
	}
	$(document).on('click', '.opt-slt__btn', function () {
		var $s = $(this).closest('.opt-slt'), open = $(this).attr('aria-expanded') !== 'true';
		closeSlt($('.opt-slt'));
		if (open) {
			$(this).attr('aria-expanded', 'true');
			$s.find('.opt-slt__list').prop('hidden', false).find('li').attr('tabindex', function () { return $(this).is('[aria-disabled="true"]') ? null : -1; });
			var li = $s.find('li[aria-selected="true"]')[0], cont = $s.closest('.layer-box_cont')[0];
			if (li) li.focus({ preventScroll: true });
			if (cont) { // 펼친 목록이 팝업 아래로 가려지지 않게 (목록이 더 길면 고른 줄이 위에 보이게)
				var c = cont.getBoundingClientRect(), b = $s[0].getBoundingClientRect();
				if (b.bottom > c.bottom) cont.scrollTop += Math.min(b.bottom - c.bottom + 4, b.top - c.top);
			}
		}
	});
	$(document).on('click keydown', '.opt-slt__list li', function (e) {
		if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
		if ($(e.target).is('.etc-btn') || $(this).is('[aria-disabled="true"]')) return;
		e.preventDefault();
		var $s = $(this).closest('.opt-slt');
		$(this).attr('aria-selected', 'true').siblings().attr('aria-selected', 'false');
		$s.find('.opt-slt__val').text($(this).data('v'));
		closeSlt($s);
		$s.find('.opt-slt__btn').trigger('focus');
	});

	// [신규] 태블릿·모바일 하단 고정 결제바 : 결제금액 버튼이 화면에 보이거나 그보다 아래로 내려가면 숨김. 항상 보이는 화면(cart2_rwd.html)은 aria-hidden 이 없어 제외
	var $float = $('.payBx-float[aria-hidden]'), btns = document.querySelector('.payBx-btns');
	if ($float.length && btns && 'IntersectionObserver' in window) {
		new IntersectionObserver(function (en) {
			var e = en[0], hide = e.isIntersecting || e.boundingClientRect.top < 0;
			$float.attr('aria-hidden', hide || $('.odr-wrap').hasClass('is-empty')).find('button').attr('tabindex', hide ? -1 : null);
		}).observe(btns);
	}
});
