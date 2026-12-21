/* ==========================================================================
   [미리보기 전용] 실서버에 올리지 마세요.
   실서버는 cmUI 기능을 쓴다 : 수량 setPlus/setMinus, 펼침 toggleCont, 찜 wishBtns,
   추천상품 가로 넘김 swiper(data-slider). 전체선택과 하단 고정 결제바는 개발에서 연결.
   ========================================================================== */
$(function () {
	// 수량 (실서버 setPlus / setMinus)
	$('.qty').on('click', '.minus, .plus', function () {
		var $inp = $(this).siblings('.input');
		var n = parseInt($inp.val(), 10) || 1;
		n = $(this).hasClass('plus') ? n + 1 : Math.max(1, n - 1);
		$inp.val(n);
	});

	// 전체선택
	var $opts = $('.pay-opt__info input:not(:disabled)');
	$('#cart_all').on('change', function () { $opts.prop('checked', this.checked); });
	$opts.on('change', function () { $('#cart_all').prop('checked', $opts.length === $opts.filter(':checked').length); });

	// 배송그룹 주문금액 상세 펼침 (실서버 toggleCont)
	$('.pay-btm-cost__tog').on('click', function () {
		var open = $(this).attr('aria-expanded') !== 'true';
		$(this).attr('aria-expanded', open).find('.ir').text(open ? '주문금액 상세 닫기' : '주문금액 상세 보기');
		$('#' + $(this).attr('aria-controls')).prop('hidden', !open);
		$(this).closest('.pay-btm-cost').toggleClass('is-open', open);
	});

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
	   [신규] 팝업 3종 (미리보기용 여닫기. 실서버는 cmUI openLyr('dim', 1, this) / closeLyr)
	   ---------------------------------------------------------------------- */
	var $opener = null;
	function openLyr(id, btn) {
		var $l = $('#' + id);
		if (!$l.length) return;
		$opener = $(btn);
		// 옵션변경 : 누른 상품의 이미지·브랜드·상품명을 팝업에 채운다 (데이터는 개발에서 연결)
		if (id === 'lyr_odr_option') {
			var $item = $(btn).closest('.cart-item');
			$l.find('.gdImg img').attr('src', $item.find('.pay-gds .gdImg img').attr('src'));
			$l.find('.gdsTitle-brd').text($item.find('.pay-gds .gdsTitle-brd').text());
			$l.find('.gdsTitle-title').text($item.find('.pay-gds .gdsTitle-title').text());
		}
		$l.addClass('is-open');
		$('html').addClass('lyr-on');
		$l.find('.layer-box_cont').scrollTop(0);
		$l.find('.layer-close').trigger('focus');
	}
	function closeLyr($l) {
		$l.removeClass('is-open');
		closeSlt($l.find('.opt-slt'));
		if (!$('.layer-wrap.is-open').length) $('html').removeClass('lyr-on');
		if ($opener) $opener.trigger('focus');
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

	// 쿠폰 다운받기 : 받으면 받기완료로 바뀐다
	function cpnDone($item) {
		$item.addClass('is-done').find('.cpn-item__down').prop('disabled', true).html('<span>받기<br>완료</span>');
	}
	$('.cpn-list').on('click', '.cpn-item__down', function () { cpnDone($(this).closest('.cpn-item')); });
	$('.cpn-all').on('click', function () {
		$(this).closest('.layer-box').find('.cpn-item:not(.is-done)').each(function () { cpnDone($(this)); });
	});

	// 옵션 선택 (실서버에 fn_listbox 가 있으면 그것을 쓴다)
	function closeSlt($s) {
		$s.find('.opt-slt__btn').attr('aria-expanded', 'false');
		$s.find('.opt-slt__list').prop('hidden', true);
	}
	$('.opt-slt__btn').on('click', function () {
		var $s = $(this).closest('.opt-slt'), open = $(this).attr('aria-expanded') !== 'true';
		closeSlt($('.opt-slt'));
		if (open) {
			$(this).attr('aria-expanded', 'true');
			$s.find('.opt-slt__list').prop('hidden', false).find('li').attr('tabindex', function () { return $(this).is('[aria-disabled="true"]') ? null : -1; });
			$s.find('li[aria-selected="true"]').trigger('focus');
		}
	});
	$('.opt-slt__list').on('click keydown', 'li', function (e) {
		if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
		if ($(e.target).is('.etc-btn') || $(this).is('[aria-disabled="true"]')) return;
		e.preventDefault();
		var $s = $(this).closest('.opt-slt');
		$(this).attr('aria-selected', 'true').siblings().attr('aria-selected', 'false');
		$s.find('.opt-slt__val').text($(this).find('.name').text());
		closeSlt($s);
		$s.find('.opt-slt__btn').trigger('focus');
	});

	// [신규] 태블릿·모바일 하단 고정 결제바 : 결제금액 버튼이 화면에 보이거나 그보다 아래로 내려가면 숨김
	var $float = $('.payBx-float'), btns = document.querySelector('.payBx-btns');
	if ($float.length && btns && 'IntersectionObserver' in window) {
		new IntersectionObserver(function (en) {
			var e = en[0], hide = e.isIntersecting || e.boundingClientRect.top < 0;
			$float.attr('aria-hidden', hide).find('button').attr('tabindex', hide ? -1 : null);
		}).observe(btns);
	}
});
