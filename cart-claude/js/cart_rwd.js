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

	// [신규] 태블릿·모바일 하단 고정 결제바 : 결제금액 버튼이 화면에 보이거나 그보다 아래로 내려가면 숨김
	var $float = $('.payBx-float'), btns = document.querySelector('.payBx-btns');
	if ($float.length && btns && 'IntersectionObserver' in window) {
		new IntersectionObserver(function (en) {
			var e = en[0], hide = e.isIntersecting || e.boundingClientRect.top < 0;
			$float.attr('aria-hidden', hide).find('button').attr('tabindex', hide ? -1 : null);
		}).observe(btns);
	}
});
