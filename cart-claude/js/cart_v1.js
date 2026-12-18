/* 장바구니 UI (퍼블 확인용 - 실서버는 cmUI / odr config 구조로 이관) */
$(function () {
	var $all = $('#chk_all');
	var $items = $('.chk-item');

	// 전체선택
	$all.on('change', function () {
		$items.prop('checked', this.checked);
	});
	$items.on('change', function () {
		$all.prop('checked', $items.length === $items.filter(':checked').length);
	});

	// 수량 +/-
	$('.qty').on('click', 'button', function () {
		var $inp = $(this).siblings('.input');
		var val = parseInt($inp.val(), 10) || 1;
		val = $(this).hasClass('plus') ? val + 1 : Math.max(1, val - 1);
		$inp.val(val);
	});

	// 찜하기 토글
	$('.sp-wish').on('click', function () {
		var on = $(this).attr('aria-pressed') === 'true';
		$(this).attr('aria-pressed', String(!on)).toggleClass('on', !on);
	});

	// 프로모션 코드 입력 시 적용버튼 활성
	$('#promo_code').on('input', function () {
		$(this).siblings('.btn').prop('disabled', !$.trim(this.value));
	});

	// 프로모션 적용 취소
	$('.crt-promo__applied .del').on('click', function () {
		$(this).closest('.crt-promo__applied').remove();
	});
});
