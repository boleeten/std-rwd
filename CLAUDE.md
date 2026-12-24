# STANDARD V3 쇼핑몰 퍼블리싱 가이드

Figma 디자인을 이 쇼핑몰의 기존 퍼블리싱 방식에 맞는 정적 HTML/CSS/JS로 만든다.
결과물은 개발자가 받아서 데이터와 기능을 연결한다.

- 요청하는 사람은 **디자이너**다. 한글로, 쉬운 말로 설명한다.
- 근거: 메인, 상품상세, 장바구니 소스(자세히), 주문서, 로그인, 팝업 1개(구조만), 장바구니 Figma. 확인일 2026-12-11. 이 범위 밖은 맨 아래 **미확인** 항목을 먼저 본다.

## 1. 가장 중요한 규칙

1. **새로 만들기 전에 기존 것을 찾는다.** 같은 영역의 기존 페이지를 먼저 읽고 구조와 클래스를 재사용한다.
2. **기존 소스를 볼 수 없으면 추측하지 말고 요청한다.** 클래스 이름을 지어내지 않는다.
3. **새로 만든 클래스, CSS, JS는 `[신규]`로 표시**하고 작업 끝에 목록으로 보고한다.
4. **`/fo/css/`의 압축된 CSS를 직접 고치지 않는다.** 원본은 `/fo/sass/`의 SCSS다. 원본을 받지 못했으면 신규 CSS만 별도 파일로 낸다.
5. **디자인에 없는 상태를 임의로 만들지 않는다.** 빠진 상태는 먼저 질문한다(7번).

## 2. 환경과 파일 위치

- 이 문서는 PC(`/fo/`) 기준이다. 모바일은 `/mo/`에 HTML과 CSS가 **따로** 있다(반응형 아님). 모바일 작업이면 `/mo/`의 같은 페이지를 먼저 본다.
- jQuery 3.6.0, 사내 모듈 로더 `overpass.require` 2.3.6, Swiper 3.4.2(최신 버전 문법을 쓰지 않는다)
- React, Vue, Tailwind 등 새 프레임워크나 라이브러리를 추가하지 않는다. CSS 변수(`--x`)도 기존 CSS에서 쓰지 않는다.
- 개발 서버 `http://std-v3.design.overpass.co.kr` 는 로그인이 필요하다. 비밀번호를 입력하지 말고, 로그인된 브라우저나 소스 파일을 요청한다.

| 종류 | 위치 |
|---|---|
| HTML | `/fo/html/ko/{영역}/{페이지}.html` |
| SCSS 원본 | `/fo/sass/` |
| CSS (빌드 결과) | `/fo/css/` |
| 팝업 HTML | `/fo/html/ko/common/layers/{팝업 이름}.html` |
| 팝업 CSS | `/fo/css/layers/` |
| 이미지 | `/fo/images/{영역}/`, 공통은 `/fo/images/common/` |
| 페이지 JS | `/fo/js/{영역}/config.js`, `/fo/js/{영역}/module/` |
| 라이브러리 | `/js/lib/` |

| 영역 | 뜻 | 예시 | CSS (부르는 순서) |
|---|---|---|---|
| `main` | 메인 | `main/main.html` | common, main, standard |
| `gds` | 상품 | `gds/details.html` | 4개. 기존 파일에서 복사 |
| `odr` | 장바구니, 주문서 | `odr/cart.html`, `odr/order.html` | common, odr, pay, standard |
| `mem` | 로그인 | `mem/login.html` | common, mem, standard |

SCSS 구성: `common.scss`, `odr.scss` 등 영역 파일 + `comp/`(`_base` 믹스인, `_color` 색상, `_font`, `_reset`) + `std/`(영역별 테마) + `screen/`(화면 폭별)

- 신규 스타일은 영역 파일에 넣고 `comp/_base.scss`의 믹스인을 먼저 찾아 쓴다. 글자 크기 `f14` `b14` `e14` `em14` 형태, 말줄임 `ellip`, 정렬 `flex_center` 등이 있다. **정의를 읽고 쓴다.**

## 3. 페이지 뼈대

```html
<body>
<!-- WRAP -->
<div class="wrap" data-point="p-color_0" data-cont="base">
	<div id="accessibility" class="accessibility">…</div>
	<!-- CONTAINER -->
	<div class="container root-odr">
		<!-- HEADER -->
		<script src="/fo/html/ko/common/incHeader.js"></script>
		<!--// HEADER -->
		<!-- CONTENT -->
		<div id="contents" class="contents" role="main">
			<!-- 여기만 작업 -->
		</div>
		<script type="text/javascript">
			/* overpass.require 호출 (6번) */
		</script>
		<!-- //CONTENT -->
		<!-- FOOTER -->
		<script src="/fo/html/ko/common/incFooter.js"></script>
		<!-- //FOOTER -->
	</div>
</div>
</body>
```

- 위는 구조 요약이다. 실제 파일은 **같은 영역의 기존 페이지를 복사**하고 `#contents` 안만 바꾼다.
- 헤더와 푸터는 공통 파일이 넣어 준다. 새로 만들거나 고치지 않는다.
- `<title>`은 `STANDARD_V3 | 페이지명`
- 들여쓰기는 탭, 영역은 주석으로 감싼다: `<!-- 영역명 -->` … `<!-- // 영역명 -->`

## 4. 클래스 규칙

이름 방식이 섞여 있으니 통일하려 하지 말고 **옆에 있는 코드의 방식을 따른다.**

- 영역-요소: `odr-head`, `cart-item` / 그 하위: `odr-head__title`, `pay-opt__qty`
- 상품 정보 계열: `gdsTitle-brd`, `gdsPrice-prc`
- 박스 계열: `payBx-price`, `payBx-btns`

### 공통

| 클래스 | 용도 |
|---|---|
| `sp-tx` / `sp-bg` / `sp-bgc` | 포인트 컬러 글자 / 배경 / 배경색. **색상값을 직접 쓰지 않는다.** `data-point`의 `p-color_0`~`p-color_11` 12가지 테마로 바뀐다 |
| `.wrap`의 `std-round` / `std-rectangle` / `std-dim` | 사이트 공통 설정. 모서리 라운드(없으면 사각, 버튼·입력창·팝업·썸네일 등 전체) / 상품 썸네일 3:4(없으면 1:1) / 썸네일 회색 막. 모서리·비율은 `.gdImg`에 걸린다. 값은 codingguide.md 1장 |
| `ir` | 화면에 안 보이는 스크린리더용 글자 |
| `btn` + 크기 | 지금 실서버: `pg` 높이 56, `mg` 48(팝업), 기본 44, `sd` 36, `ssd` 24. **Figma 높이(54/48/42/36/32/26)로 맞추기로 결정**(2026-12-16, styleguide.md 12장). SCSS 반영 전이므로 코드에서 높이를 임의로 덮어쓰지 않는다 |
| `btn` + 색 | 없음 = 진회색 채움, `sp` 포인트 채움, `ln` 흰 바탕 테두리, `ln sp` 포인트 테두리 |
| `chk sd` | 체크박스와 라디오 공통 |
| `ptxt` / `ptxt sd` | 입력창을 감싼다. 높이 44(글자 14px) / 36(13px), Figma 목표 42 / 36. 오류는 `ptxt error`, 지우기 버튼은 안쪽 `button.del`, 화면에 라벨이 안 보이면 `label.ir`. 새 입력창 스타일을 만들지 않는다 |
| `slt sd`, `qty sd` | 셀렉트, 수량 |
| `prc rd` | 할인 금액(빨강) |

버튼 글자는 `<em>`으로 감싼다: `<button type="button" class="btn pg sp"><em>구매하기</em></button>`

### 상품 카드 (목록, 추천상품)

```html
<div class="gdsList">
  <ul class="gdsList-wrap">
    <li>
      <div class="gdImg">
        <a href="#"><span class="img"><img src="" alt="상품명"><img class="sub-trans" src="" alt=""></span></a>
        <button type="button" class="sp-wish" aria-label="좋아요 추가" aria-pressed="false"></button>
      </div>
      <div class="gdInfo">
        <a href="#">
          <span class="gdsTitle">
            <span class="gdsTitle-brd">브랜드</span>
            <span class="gdsTitle-title">상품명</span>
          </span>
          <span class="gdsPrice">
            <span class="gdsPrice-rm sp-tx"><em class="ir">할인</em><b>20</b>%</span>
            <span class="gdsPrice-prc"><em class="ir">판매가</em><b>150,000</b><em>원</em></span>
            <span class="gdsPrice-ori"><em class="ir">정상가</em><b>200,000</b></span>
          </span>
          <span class="gdsTags"><em>신상품</em><em>예약상품</em></span>
          <span class="gdsEtc"><span class="gdsEtc-st"><em>4.5<b class="ir">별점</b></em><em>(334)<b class="ir">리뷰</b></em></span></span>
        </a>
      </div>
    </li>
  </ul>
</div>
```

`img.sub-trans`는 보조 이미지(마우스오버용으로 추정, 없으면 생략)다. 품절 상품은 `span.img` 앞에 `<span class="state"><em>일시품절</em></span>`을 넣는다.

### 장바구니 (`odr`)

- 틀: `odr-wrap` > `odr-cont`(왼쪽) + `odr-fixed` > `odr-fixed-contain`(오른쪽 고정)
- 제목과 단계: `odr-head` > `odr-head__title` > `h2` + `dl.odr-head__process`(현재 단계 `aria-current="page"`)
- 목록: `odr-base` > `cart-all`(전체선택) + `ul.cart-group` > `li` + `cart-noti` > `ntcLst`(유의사항)
- 상품: `cart-item` > `pay-gds`(상품정보) + `pay-opt`(옵션, 반복)
- 옵션 한 줄: `pay-opt__info` `pay-opt__qty` `pay-opt__price` `pay-opt__quick`(바로구매) `pay-opt__del`(삭제)
- 묶음 합계: `pay-btm-cost` > `row` (숫자 `b`, 기호 `i`, 합계 `strong`)
- 결제금액: `payBx` > `dl.payBx-price`(`dd.total` 합계, `dd.save` 적립) + `payBx-btns`
- 추천상품: `odr-product` > `h3` + 상품 카드

### 주문서와 로그인

- 주문서: `odrBx` > `odrBx-title` > `h3` + `odrBx-cont`. 주문자, 배송지, 할인, 결제수단 등 섹션마다 반복한다.
- 로그인: `mem-wrap` > `h2` + `mb-log` > `ptxt`(아이디, 비밀번호)

### 팝업(레이어)

파일을 따로 만들고 여는 버튼에 `data-owns="팝업 이름"`을 적는다. 이름은 `lyr_{영역}_{내용}` (예: `lyr_pay_option`).

```html
<div class="layer-wrap" id="lyr_pay_option">
	<div class="layer-box sd">
		<div class="layer-box_hd"><h3 class="title">제목</h3></div>
		<div class="layer-box_cont bar_scr">
			<div class="lyr_pay_option">…내용…</div>
		</div>
		<div class="btn-set full">
			<button type="button" class="btn mg ln"><em>취소</em></button>
			<button type="button" class="btn mg sp"><em>확인</em></button>
		</div>
		<button type="button" class="layer-close" aria-label="닫기"></button>
	</div>
</div>
```

구조 요약이다. 실제로는 기존 팝업 파일을 복사해서 만든다.

### 상품상세 (`gds`)

- `gds-head`(경로) + `gds-grid` > `gds-visual`(이미지) + `gds-aside`(구매정보)
- 모양 변경은 클래스를 덧붙인다: `type-b`, `tp-a` / `tp-b` / `tp-c`, `el-zoom`, `anchor`

### 메인 (`main`)

- 관리자가 모듈을 조합하는 화면이다: `area_lv1` > `mnBx` > `mnBx-title` + `mnBx-cont` > `mnBx-wrap`
- 기존 모듈: 자율배너(6종), 쇼핑상품, 띠배너, 바로가기, 기획전, 동영상. **먼저 이 모듈로 가능한지 확인**한다.
- `module-add`, `module-edit`, `module-title`, `module-txt`는 관리자 편집 UI다. 임의로 지우거나 디자인 요소로 쓰지 않는다.

## 5. 접근성 (기존 수준 유지)

- 모든 `img`에 `alt`, 장식 이미지는 `alt=""`
- 모든 `button`에 `type="button"`, 아이콘 버튼에는 `aria-label`
- 체크박스는 `input` + `label for` 연결
- 레이어를 여는 버튼은 `aria-haspopup="dialog"`, 켜고 끄는 버튼은 `aria-pressed`
- 탭은 `role="tab"`, `aria-controls`, `aria-selected`
- 할인율, 판매가처럼 숫자만 보이는 곳에는 `ir`로 설명을 넣는다

## 6. JS 규칙

페이지마다 공통 설정 → 영역 설정 순서로 부른다.

```js
overpass.require.load(['/fo/js/common/config.js'], function() {
	overpass.require.load(['/fo/js/odr/config.js'], function() {})
})
```

기능은 영역 `config.js`에서 `cmUI`를 부른 다음, 요소가 있을 때만 실행한다.

```js
overpass.require.load(['cmUI'], function () {
	if($('.대상').length > 0){ /* 실행 */ }
});
```

- 탭 `gtTabs`(`data-tabs`), 슬라이드 `swiper`(`data-slider`), 레이어 `openLyr('dim', 1, this)` / `closeLyr`는 기존 기능을 쓴다. 직접 만들지 않는다.
- 아래도 `cmUI.js`(`/fo/js/common/module/`)에 이미 있다. 사용법은 파일에서 확인한다: 수량 `setPlus` `setMinus`, 찜 `wishBtns`, 아코디언 `fn_accordion`, 펼침 `toggleCont`, 앵커 이동 `idxAnchor`, 입력 지우기 `fn_inpClear`, 비밀번호 보기 `fn_psw`, 글자 수 제한 `limitText`, 천 단위 콤마 `comma`, 툴팁 `fn_tool_tip`, 드롭다운 `fn_listbox`
- `swiper-slide-active`, `swiper-container-horizontal` 등 Swiper가 실행 중에 붙이는 클래스는 HTML에 쓰지 않는다.

## 7. 작업 순서

1. **확인**: Figma 프레임, 들어갈 파일 위치, 참고할 기존 페이지, 필요한 상태. 없는 것만 한 번에 질문한다.
2. **대조**: 디자인을 기존 클래스와 짝지어 재사용할 것과 새로 만들 것을 나눈다.
3. **작성**: 기존 구조로 만들고 신규 부분에 `[신규]` 주석을 단다.
4. **검증**: 브라우저로 열어 Figma와 비교하고 버튼 동작을 확인한다.
5. **보고**: 아래 형식으로 알린다.

**상태 확인 목록** (해당하는 것만): 기본, 빈 화면, 품절, 여러 개일 때, 긴 글자, 선택/비선택, 비활성, 오류 메시지, 로그인 전후, 레이어 열림

**보고 형식**: 만든 파일 / 재사용한 클래스 / 신규 클래스와 이유 / SCSS·JS에 반영할 부분 / 확인 못 한 것

**미리보기용 CSS 주의**: 실서버 CSS를 흉내 낸 코드(`{페이지}_preview.css`)와 신규 CSS(`{페이지}_new.css`)는 **파일을 나누고**, 미리보기 파일은 실서버에 올리면 안 된다고 표시한다. 신규 CSS의 이미지 경로는 `/fo/images/{영역}/`로 바꿔야 한다고 보고에 적는다.

## 7-1. GitHub에 올리고 주소 걸기 (2026-12-18 디자이너 요청)

파일을 만들거나 고치면 **매번** GitHub에 올리고 주소를 알려 준다. 따로 묻지 않는다.

- 저장소: `boleeten/std-rwd` (공개). 작업 폴더 `/Users/leebo/STD_V4` 전체가 저장소다. `.claude/`, `.impeccable/`은 올리지 않는다(.gitignore).
- 화면 보기(GitHub Pages)는 `gh-pages` 브랜치에서 나온다. `main`에 올린 다음 같은 내용을 `gh-pages`에도 보낸다.

```bash
git add -A
git commit -m "무엇을 바꿨는지 한 줄"
git pull --rebase origin main
git push origin main
git push origin main:gh-pages
```

- 메인의 Claude 수정 도구가 **저장**을 누르면 GitHub에 직접 커밋한다(패션 메인은 `main_rwd.html`, `main_rwd_new.css` / 종합몰 메인은 `main2_rwd.html`, `main2_rwd_new.css`). 관리자의 **사이트 설정 > 모두에게 적용**도 `common-claude/site.json`을, **GNB 메뉴 관리 > 저장**은 `common-claude/gnb.json`을, **페이지·링크 > 연결도 보기 > 저장**은 `common-claude/flow.json`을 직접 커밋한다. 그래서 내 컴퓨터 파일이 뒤처질 수 있으니 고치기 전에 `git pull --rebase origin main`을 하고, 올릴 때도 커밋한 뒤 push 전에 한 번 더 한다.

- 보고할 때 바뀐 파일마다 주소 두 개를 건다.
  - 화면 보기: `https://boleeten.github.io/std-rwd/{경로}` (올린 뒤 1~2분 지나야 바뀐 화면이 보인다)
  - 코드 보기: `https://github.com/boleeten/std-rwd/blob/main/{경로}`
- 공개 저장소다. 비밀번호, 키, 개인정보가 섞이지 않았는지 올리기 전에 확인한다. 저장 기록의 작성자 이메일은 GitHub noreply 주소를 쓴다.
- 저장소를 새로 만들거나 설정을 바꾸는 일은 디자이너에게 부탁한다(연결된 GitHub 권한으로는 안 됨).

## 8. Figma 값

색상 (장바구니 Figma 기준)

| 이름 | 값 | 이름 | 값 |
|---|---|---|---|
| Text/default | `#181A1D` | Point/blue-500 | `#486AF4` → `sp-*` 사용 |
| Text/sub | `#54565B` | Point/blue-100 | `#D9E0FD` |
| Text/info | `#74767C` | Point/blue-50 | `#ECF1FC` |
| Text/disable | `#B1B3B8` | system/error | `#ED1C24` |
| Border/Default | `#DEDEE4` | bg/light | `#F8F8FA` |
| Border/subtle | `#ECEDF2` | | |

- 폰트: Pretendard 400/600, 자간 -2%, 줄간격 1.4(버튼 등 일부 1.3). Figma의 영문·숫자는 Owners Text지만 **웹폰트 라이선스가 없어 Pretendard 600으로 만든다**(2026-12-17 결정). 나중에 비슷한 폰트로 일괄 변경 예정이니 폰트 파일을 임의로 넣지 않는다. 장바구니 실서버 크기: 상품 가격 16px, 최종 합계 20px, 배송그룹 합계 14px, 수량 13px(모두 600), 결제금액 목록 14px(400)
- 폭: 헤더와 푸터 1420px, 장바구니 본문 1280px(왼쪽 800 + 간격 60 + 오른쪽 420, 2026-12-23 결정. 이전 실서버는 1240px)
- 예시 문구 `{26SUMMER}`처럼 `{ }` 안의 글자는 개발자가 데이터로 바꿀 자리다.
- 설명에 "❌ 사용하지 마세요"라고 적힌 아이콘은 원본 소스다(아이콘 자체를 쓰지 말라는 뜻이 아니다). 이 원본이 컴포넌트를 거치지 않고 화면에 바로 들어가 있으면 디자이너에게 알린다.
- 오타로 보이는 문구(예: "적립에정금액")는 임의로 고치지 말고 알린다.

## 9. 미확인 (추측하지 말고 확인할 것)

확인되면 이 항목을 지우고 위 규칙에 옮긴다.

- [ ] SCSS 빌드 방법(도구와 명령). `/fo/sass/`가 최신 원본이 맞는지도 퍼블리셔에게 확인
- [ ] 소스 저장소(Git 등)와 작업 파일을 전달하는 방법
- [ ] 마이페이지(`mys`), 상품 목록, 주문완료의 구조
- [ ] 모바일(`/mo/`)의 클래스와 화면 규칙
- [ ] 지원 브라우저 범위 (실서버 CSS가 `aspect-ratio`, `:has()`를 써서 IE는 지원하지 않는 것으로 보임)
