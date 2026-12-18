/* [미리보기 전용] 실서버에 올리지 마세요.
   실서버 공통 설정 클래스(.wrap 의 std-round / std-rectangle / std-dim)를 화면에서 붙였다 떼어 보는 버튼입니다.
   실서버에서는 관리자 설정에 따라 이 클래스가 .wrap 에 붙습니다. */
$(function () {
	var $wrap = $('.wrap');
	var groups = [
		{ cls: 'std-round', label: '모서리', off: '사각', on: '라운드' },
		{ cls: 'std-rectangle', label: '썸네일 비율', off: '1:1', on: '3:4' },
		{ cls: 'std-dim', label: '썸네일 막', off: '끔', on: '켬' }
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
		}
		$off.on('click', function () { set(false); });
		$on.on('click', function () { set(true); });
		set($wrap.hasClass(g.cls));
		$panel.append($box);
	});
	$('body').append($panel);
});
