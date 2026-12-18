/* 장바구니 반응형 (퍼블 확인용)
   실서버: 체크박스, 수량, 좋아요, 탭, 아코디언은 cmUI 공통 동작 사용 → 아래 [신규] 프로모션 부분만 odr config 에 추가 */
$(function () {
	/* ---- 미리보기용 (실서버 cmUI 대체) ---- */
	var $all = $('#cart-all');
	var items = function () { return $('.cart-group > li:visible .chk input:not(:disabled)'); };
	$all.on('change', function () { items().prop('checked', this.checked); });
	$('.cart-group .chk input').on('change', function () { $all.prop('checked', items().length === items().filter(':checked').length); });

	$('.qty').on('click', 'button', function () {
		var $inp = $(this).siblings('.input');
		var val = parseInt($inp.val(), 10) || 1;
		$inp.val($(this).hasClass('plus') ? val + 1 : Math.max(1, val - 1));
	});

	$('.sp-wish').on('click', function () {
		var on = $(this).attr('aria-pressed') === 'true';
		$(this).attr({ 'aria-pressed': String(!on), 'aria-label': on ? '좋아요 추가' : '좋아요 해제' });
	});

	$('.cart-tabs').on('click', 'button', function () {
		$(this).attr('aria-selected', 'true').siblings().attr('aria-selected', 'false');
	});

	$('.mo-foot__btn').on('click', function () {
		var open = $(this).attr('aria-expanded') === 'true';
		$(this).attr('aria-expanded', String(!open)).next().toggle(!open);
	});

	/* ---- [신규] 프로모션 코드 ---- */
	$('#promo_code').on('input', function () {
		$(this).closest('.promoBx-inp').find('.btn').prop('disabled', !$.trim(this.value));
	});
	$('.promoBx-applied .del').on('click', function () {
		$(this).closest('.promoBx-applied').remove();
		$('#promo_code').val('').trigger('focus').trigger('input');
	});
});
