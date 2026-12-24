# STANDARD 코딩 가이드

> 디자인을 실서버 퍼블리싱 방식에 맞게 만들기 위한 기준.
> 근거: 실서버 소스 분석(메인, 상품상세, 장바구니, 주문서, 로그인, 팝업 1개) + 장바구니 Figma 퍼블리싱 작업(`cart-claude/`) + 패션 메인 반응형 작업(`main-claude/`, 2026-12-17).
> 확인일 2026-12-11 / 정리 2026-12-15
> 짝 문서: **styleguide.md** (Figma 디자인 값). 색, 글자, 아이콘의 "값"은 styleguide.md를 보고, 이 문서는 "코드에서 어떻게 쓰는지"를 다룬다.

---

## 0. 읽는 법

- **1부**는 디자이너가 디자인하면서 알아 둘 코드의 틀(이미 있는 크기, 색 방식, 폭).
  이 틀 안에서 디자인하면 기존 코드를 그대로 쓸 수 있고, 벗어나면 `[신규]` 작업이 된다.
- **2부**는 퍼블리싱할 때 지킬 규칙.
- 상태 표시: ✅ 확인됨 / ❓ 아직 확인 못 함(9장)

---

# 1부. 디자인할 때 알아 둘 것

## 1. 이미 정해져 있는 크기

새 크기를 쓰면 새 CSS를 만들어야 한다. 가능하면 아래 값 안에서 고른다.

> **2026-12-16 결정: 높이는 Figma 디자인 시스템 값을 따른다.** 아래 표의 "Figma(목표)"로 디자인한다.
> "지금 실서버"와 다른 값은 퍼블리셔가 SCSS 원본에서 고쳐야 하고, 공통 부품이라 모든 페이지가 함께 바뀐다. 고치기 전까지는 실서버에 반영되지 않은 상태다. 전체 표는 styleguide.md 12장.

### 버튼 `btn`

| 코드 | Figma(목표) | 지금 실서버 | 쓰는 곳 |
|---|---|---|---|
| `btn pg` | **54** | 56 | 페이지의 큰 버튼(구매하기 등) |
| `btn mg` | 48 | 48 | 팝업 버튼 |
| `btn` (기본) | **42** | 44 | 보통 버튼 |
| `btn sd` | 36 | 36 | 작은 버튼 |
| (없음, 새로 만듦) | **32** | — | Figma Small |
| `btn ssd` | **26** | 24 | 아주 작은 버튼 |

| 코드 | 모양 |
|---|---|
| `btn` (색 클래스 없음) | 진회색 채움 |
| `btn sp` | 포인트 컬러 채움 |
| `btn ln` | 흰 바탕 + 회색 테두리 |
| `btn ln sp` | 흰 바탕 + 포인트 컬러 테두리 |

### 입력창, 선택 요소

| 코드 | 크기 | 비고 |
|---|---|---|
| `ptxt pg` | 높이 48 | 큰 입력창 |
| `ptxt` | 높이 **42** (지금 실서버 44), 글자 14px | 기본 입력창 |
| `ptxt sd` | 높이 36, 글자 13px | 작은 입력창 |
| (없음, 새로 만듦) | 높이 54 | Figma X Large 입력창, 셀렉트 48·54 |
| `ptxt error` | — | 오류 상태 |
| `chk` / `chk sd` | **22 / 18** (지금 실서버 24 / 20) | 체크박스와 라디오 공통 |
| `slt` / `slt sd` | **42** (지금 44) / 36 | 셀렉트 |
| `qty` / (새로 만듦) / `qty sd` | 36 / **32** / 28 | 수량(− 숫자 +). 36·28은 실서버와 같음. `qty pg` 46은 Figma에 없음 |
| `gtTabs ln` / `gtTabs ln sd` | **64** (지금 66) / **48** (지금 46) | 밑줄 탭 |

> 입력창 모양을 새로 디자인하면 공통 `ptxt`를 쓸 수 없다. 배치(옆에 버튼 붙이기 등)만 바꾸는 것은 괜찮다.
> 예: 장바구니 프로모션 코드 입력창은 `ptxt`를 그대로 쓰고 버튼을 옆에 붙이는 배치만 새로 만들었다(`promoBx`, 5장).

### 화면 폭 (PC)

| 영역 | 폭 |
|---|---|
| 헤더, 푸터 | 1420 |
| 장바구니 본문 | 1280 = 왼쪽 800 + 간격 60 + 오른쪽 420 (2026-12-23 결정. 이전 실서버는 1240). 1200~1359px은 왼쪽만 줄고, 1024~1199px은 간격 40 + 오른쪽 340 |
| 메인 본문 | 1420 (`mnBx-wrap` 최대 1468 - 좌우 여백 24). 메인 배너·띠배너처럼 `mnBx-wrap.wide`는 화면 끝까지 |

### 모서리, 썸네일 비율 (사이트 공통 설정)

관리자 설정에 따라 `.wrap`에 클래스가 붙어 **사이트 전체**가 바뀐다. 실서버 `common.css`, `main.css`에 이미 있다(2026-12-16 확인).

| 클래스 | 없을 때(기본) | 붙었을 때 |
|---|---|---|
| `std-round` | 사각 | 모서리 라운드 |
| `std-rectangle` | 상품 썸네일 1:1 | 상품 썸네일 3:4 |
| `std-dim` | 없음 | 상품 썸네일 위 옅은 회색 막 |

```html
<div class="wrap std-round std-rectangle" data-point="p-color_0" data-cont="base">
```

**`std-round`는 썸네일만이 아니라 부품 전체의 모서리를 바꾼다.**

| 부품 | 사각(기본) | 라운드 |
|---|---|---|
| 버튼 `btn` / `btn sd` / `btn ssd` | 4 / 4 / 2 | 10 / 8 / 6 |
| 입력창 `ptxt`, 셀렉트 `slt` / `sd` | 4 | 10 / 8 |
| 수량 `qty` / `qty sd` / `qty pg` | 4 | 8 / 6 / 10 (32 높이 `qty sm`도 8, 2026-12-21 결정) |
| 체크박스 `chk` | 2 | 동그라미 |
| 팝업 `layer-box` / `sd` | 12 | **20 / 20** (2026-12-21 결정. 실서버 `layer-box` 28 → 20 변경 필요) |
| 상품 카드 `gdsList` (기본 / `n2` / `n5`·`n6` / 가로형 `ssd`) | 0 → **4로 변경 결정** (2026-12-17, styleguide 결정 사항) | 28 / 32 / 20 / 16 |
| 장바구니·주문서 썸네일 `pay-gds`, `lyr-gds` | 0 | 12 |
| 상품 카드 순위 숫자 박스 `best` [신규] | 4 | 8 (2026-12-22) |
| 옵션 선택 안 썸네일 | 0 | 8 |
| 헤더 메뉴 레이어, 탭(`gtTabs lnbx`), 메인 배너·동영상 등 | — | 실서버 CSS 참고 |

- 모서리와 비율은 바깥 `.gdImg`에 걸린다(`aspect-ratio`, `border-radius`). 안쪽 `.img`에 크기를 주지 않는다.
- `std-rectangle`은 모든 상품 썸네일에 적용된다. 장바구니 작은 썸네일도 3:4가 된다(88×88 → 88×117).
- 디자인할 때 **라운드/사각 두 모양, 1:1/3:4 두 비율**에서 모두 어색하지 않은지 본다.
- 새 부품을 만들면 `std-round`일 때 모서리를 어떻게 할지도 정한다. 예: 프로모션 입력창은 입력창과 버튼을 붙인 모양이라, 라운드일 때 바깥 모서리만 10으로 두는 `[신규]` 규칙을 따로 넣었다(5장).
- 장바구니 고유 부분(`payBx`, `pay-btm-cost` 등)의 라운드 규칙은 `odr`·`pay` CSS를 받지 못해 아직 모른다(15장).

## 2. 색은 "이름"으로 쓴다

- **포인트 컬러는 값이 고정이 아니다.** `data-point="p-color_0"` ~ `p-color_11`, 12가지 테마로 바뀐다.
  그래서 코드에서는 색값 대신 `sp-tx`(글자), `sp-bg`(배경), `sp-bgc`(배경색) 클래스를 쓴다.
  → 디자인에서 포인트 컬러(Figma `Point/blue-500`)를 쓴 곳은 테마에 따라 색이 바뀐다고 생각하고 디자인한다.
- 할인 금액 빨강은 `prc rd`.
- 나머지 색(글자, 테두리, 배경)은 styleguide.md 1장 값을 그대로 쓴다.
- CSS 변수(`--color` 같은 것)는 기존 코드에서 쓰지 않으므로 새로 도입하지 않는다.

## 3. 글자

- 실서버 폰트는 **Pretendard 400 / 600** 두 가지.
- **영문·숫자도 지금은 Pretendard 600**으로 코딩한다(2026-12-17 결정). Figma의 Owners Text는 웹폰트 라이선스가 없어 쓰지 않는다. 폰트 파일을 넣거나 다른 곳에서 불러오지 않는다.
  - 나중에 비슷한 폰트로 **일괄 변경** 예정이다. 그때는 `@font-face`에 `unicode-range`(영문·숫자·기호)를 걸어 새 폰트를 등록하고 글꼴 목록 맨 앞에 둔다. 클래스를 따로 붙이지 않으므로 HTML은 고치지 않는다.
- 장바구니 실서버 글자 크기(참고): 상품 가격 16 / 최종 합계 20 / 배송그룹 합계 14 / 수량 13 (모두 600), 결제금액 목록 14 (400)
- 글자 크기는 SCSS 믹스인(`f14`, `b14`, `e14`, `em14` 등)으로 쓴다. 정의는 `comp/_base.scss`에서 확인한다.

## 4. PC와 모바일은 따로 만든다

- PC는 `/fo/`, 모바일은 `/mo/`에 HTML과 CSS가 **따로** 있다. 한 화면이 폭에 따라 바뀌는 반응형이 아니다.
- 반응형으로 만들 때의 분기점 (2026-12-17 결정, 패션 메인 시안 1920 / 960 / 375 기준):

  | 구간 | 폭 | 따를 시안 | 헤더, 본문 좌우 여백 |
  |---|---|---|---|
  | PC | 1024px 이상 | 1920 | PC 헤더, 24 (본문 최대 1420) |
  | 태블릿 | 600 ~ 1023px | 960 | 모바일 헤더, 20 |
  | 모바일 | 599px 이하 | 375 | 모바일 헤더, 16 |

  - 960 시안이 모바일 헤더를 쓰므로 태블릿은 "모바일을 넓힌 화면"으로 본다.

- **CSS는 PC를 기본으로 쓰고, 좁아질수록 덮어쓴다** (메인 `main_rwd_new.css` 기준):

  | 순서 | CSS | 넣는 것 |
  |---|---|---|
  | 1 | `@media` 없이 | PC 값 (1920 시안) |
  | 2 | `@media (min-width:1024px)` | PC에서만 필요한 것 (예: 글자 탭을 제목 오른쪽에) |
  | 3 | `@media (min-width:1024px) and (max-width:1499px)` | 좁은 PC 보정. 시안이 없는 구간이라 1420 고정 폭을 비율로 줄이기만 한다 |
  | 4 | `@media (max-width:1023px)` | 태블릿 값 (960 시안). **모바일에도 함께 적용된다** |
  | 5 | `@media (max-width:599px)` | 모바일 값 (375 시안). 4번과 다른 것만 덮어쓴다 |

  - 그래서 태블릿만 따로 떼는 `(min-width:600px) and (max-width:1023px)`는 쓰지 않는다. 모바일이 태블릿과 같으면 5번에 아무것도 쓰지 않아도 된다.
  - 4번·5번은 파일 아래쪽에 이 순서대로 둔다. 순서가 바뀌면 모바일 값이 태블릿 값에 덮인다.
    - 예외: 메인 CSS 위쪽 상품 카드 부분에 `@media (max-width:599px)`가 하나 더 있다(모바일 작은 카드 글자). 태블릿 블록이 카드 글자를 건드리지 않아서 지금은 문제없다. 태블릿 카드 글자를 바꿀 일이 생기면 이 부분을 아래 5번으로 옮긴다.
- 그래서 디자인도 PC 프레임과 MO 프레임을 따로 준다. 한쪽만 있으면 다른 쪽은 질문한다.
- 모바일 클래스 규칙은 아직 분석하지 못했다(9장).

## 5. 지금까지 새로 만든 것 (`[신규]` 목록)

| 클래스 | 페이지 | 내용 | 실서버 반영 |
|---|---|---|---|
| `tp-peek` | 메인 | 여러 장이 이어 보이는 큰 배너(`visual-banner tp-peek`), 화면 끝까지 이어지는 상품 줄(`swiper tp-peek`) | ❓ 미반영 (`main-claude/css/main_rwd_new.css`) |
| `tp-grid`, `tb-only` | 메인 | 줄 맞춤 상품 목록. `tb-only`는 태블릿 3열에서만 보이는 상품 | ❓ 미반영 |
| `tp-grid-mo` | 메인 | PC는 옆으로 넘기고 모바일은 2열 목록 | ❓ 미반영 |
| `mnTabs tp-thumb` | 메인 | 썸네일 칩 탭(알약형, styleguide 6-1) | ❓ 미반영 |
| `mnTabs tp-side` | 메인 | PC에서 글자 탭을 제목 줄 오른쪽에 | ❓ 미반영 |
| `visual-shorts`, `visual-shorts__media` | 메인 | 영상 + 상품 카드 코너 (기존 모듈에 맞는 것이 없음) | ❓ 미반영 |
| `visual-txt__brd`, `visual-txt__logo` | 메인 | 배너 글자 위 브랜드명 줄 / 브랜드 로고 | ❓ 미반영 |
| `indicator-bar`, `indicator-dot` | 메인 | 배너 진행 막대 / 모바일 띠배너 점 표시 | ❓ 미반영 |
| `btn ln` 마우스오버 | 공통 | 회색 선 버튼에 마우스를 올리면 배경 `#F8F8FA`. 새 클래스 없음. `common.scss`에 반영 | ❓ 미반영 (`main_rwd_new.css`, `cart_rwd_new.css`) |
| `btn sp`, `btn`, `btn ln bk`, `btn ln sp` 마우스오버 | 공통 | 브랜드 채움 = 테마 색에 검정 29%를 덮음(12가지 테마 공통), 진회색 채움 `#181A1D`, 진회색 선 `#F1F1F5`, 브랜드 선 = 테마별 50번 배경. 새 클래스 없음. `common.scss`에 반영 | ❓ 미반영 (`cart_rwd_new.css`) |
| `btn-more` (`pc-txt`, `mo-txt`) | 메인 | 코너 아래 더보기 버튼. PC·모바일 문구가 다를 때 나눠 씀 | ❓ 미반영 |
| `.sp-wish[aria-pressed='true']` 그림 | 메인 | 찜 눌림 = Heart Fill 아이콘 (`ico-heart-fill.svg`, 영상 위 `ico-heart-fill-w.svg`) | ❓ 미반영 |
| `tp-mall` | 종합몰 메인 | `.container.root-main`에 붙이면 종합몰 메인 모양이 된다. 이 메인의 신규 스타일은 모두 이 클래스 안에서만 적용돼 패션 메인에 영향이 없다 | ❓ 미반영 (`main-claude/css/main2_rwd_new.css`) |
| `tp-slim`, `tp-dots`, `tp-page`, `tp-deal`, `tp-wide` | 종합몰 메인 | 낮은 메인 배너 / 점 표시 + 재생·정지 / 한 쪽씩 넘기는 상품 / 타임딜 큰 카드 / 브랜드 배너 + 상품 3개 | ❓ 미반영 |
| `tp-tab`, `tp-line`, `tp-time`, `mnBx-title__time`, `mnBx-title__more` | 종합몰 메인 | 제목 줄 옆 탭 / 코너 위 구분선 / 제목 옆 남은 시간 / 제목 옆 전체보기 | ❓ 미반영 |
| `mnTabs` + `data-style="box"` | 종합몰 메인 | 회색 바탕 묶음 탭 | ❓ 미반영 |
| `mnAccor` (`-btn` `-cont`, 열림 `li.on`), `tp-cols` | 종합몰 메인 | 번호 목록을 누르면 상품이 바뀌는 코너. PC는 왼쪽 목록 + 오른쪽 상품, 태블릿·모바일은 펼침 목록 | ❓ 미반영 |
| `tp-fill`, `n4` `n5` `n6`, `tp-icon`, `btn-side`, `btn-all` | 종합몰 메인 | 칸을 꽉 채우는 상품 줄, 한 줄 개수, 그림 바로가기, 양옆 화살표, 전체보기 버튼 | ❓ 미반영 |
| `gdsTime`, `gdsTitle-promo`, `visual-plan` | 종합몰 메인 | 상품별 남은 시간 / 상품명 위 행사 문구 / 배너 아래 상품 묶음 | ❓ 미반영 |
| `cart-empty` (`__tit` `__txt` `__btns`), `cart-bnr` | 장바구니 | 빈 장바구니 안내 / 띠배너 | ❓ 미반영 (`cart-claude/css/cart_rwd_new.css`) |
| `promoBx` (`-tit` `-form` `-btn` `-done`, 적용되면 `is-done`) | 장바구니 | 프로모션 코드 입력 | ❓ 미반영 |
| `cart-item soldout`, `pay-opt soldout`, `pay-opt__state` | 장바구니 | 품절·일시품절 | ❓ 미반영 |
| `pay-opt__line` `__low` `__max` `__nm` `__promo`, `is-set` > `set` | 장바구니 | 각인·사은품·포장지 줄 / N개 남음 / 가능수량 / N+M 행사 / 코드 적용 / 세트 구성품 | ❓ 미반영 |
| `lyr_odr_restock` (`rst-gds` `rst-info`), `opt-slt__tit`, `tp-gds` (`opt-gds__*`) | 장바구니 | 재입고 알림신청 팝업 / 옵션변경 팝업의 세트상품 선택 | ❓ 미반영 |
| `opt-slt tp-img`, `li.tp-img` | 장바구니 | 옵션 변경 팝업의 사은품·포장지 선택 (그림 56 + 이름) | ❓ 미반영 |
| 모바일 바텀 레이어 (`layer-wrap` `layer-box` `layer-box_hd` `layer-close` `btn-set`의 767 이하 규칙) | 공통 | 팝업이 화면 아래에 붙는다. 새 클래스 없음. `common.scss`에 반영 | ❓ 미반영 (`cart-claude/css/cart_rwd_new.css` 맨 아래) |

> 새 디자인을 할 때 이 목록에 있는 것은 다시 만들지 않고 재사용한다. 실서버에 반영되면 "✅ 반영"으로 바꾼다.

## 6. 디자인 넘길 때 함께 주면 좋은 것

- 상태: 기본, 빈 화면, 품절, 여러 개일 때, 긴 글자(말줄임 여부), 선택/비선택, 비활성, 오류 메시지, 로그인 전후, 레이어 열림
- 데이터로 바뀔 글자는 `{26SUMMER}`처럼 `{ }`로 표시
- 설명에 "❌ 사용하지 마세요"가 적힌 아이콘은 **원본 소스**다. 화면에 바로 넣지 말고, 이 아이콘으로 컴포넌트를 만든 뒤 그 컴포넌트(인스턴스)를 넣는다
- 팝업이면 팝업 프레임을 따로

---

# 2부. 퍼블리싱 규칙

## 7. 가장 중요한 규칙

1. **새로 만들기 전에 기존 것을 찾는다.** 같은 영역의 기존 페이지를 먼저 읽고 구조와 클래스를 재사용한다.
2. **기존 소스를 볼 수 없으면 추측하지 말고 요청한다.** 클래스 이름을 지어내지 않는다.
3. **새로 만든 클래스, CSS, JS는 `[신규]`로 표시**하고 작업 끝에 목록으로 보고한다(1부 5장에도 추가).
4. **`/fo/css/`의 압축된 CSS를 직접 고치지 않는다.** 원본은 `/fo/sass/`의 SCSS다. 원본을 받지 못했으면 신규 CSS만 별도 파일로 낸다.
5. **디자인에 없는 상태를 임의로 만들지 않는다.** 빠진 상태는 먼저 질문한다.
6. 새 프레임워크와 라이브러리(React, Vue, Tailwind 등)를 추가하지 않는다.

## 8. 환경과 파일 위치

- jQuery 3.6.0, 사내 모듈 로더 `overpass.require` 2.3.6, Swiper 3.4.2(최신 버전 문법을 쓰지 않는다)
- 개발 서버 `http://std-v3.design.overpass.co.kr`는 로그인이 필요하다. 비밀번호를 입력하지 않고, 로그인된 브라우저나 소스 파일을 요청한다.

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

**SCSS 구성**: `common.scss`, `odr.scss` 등 영역 파일 + `comp/`(`_base` 믹스인, `_color` 색상, `_font`, `_reset`) + `std/`(영역별 테마) + `screen/`(화면 폭별)

- 신규 스타일은 영역 파일에 넣는다.
- `comp/_base.scss`의 믹스인을 먼저 찾아 쓴다: 글자 크기 `f14` `b14` `e14` `em14`, 말줄임 `ellip`, 정렬 `flex_center` 등. **정의를 읽고 쓴다.**

## 9. 페이지 뼈대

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
			/* overpass.require 호출 (12장) */
		</script>
		<!-- //CONTENT -->
		<!-- FOOTER -->
		<script src="/fo/html/ko/common/incFooter.js"></script>
		<!-- //FOOTER -->
	</div>
</div>
</body>
```

- 구조 요약이다. 실제 파일은 **같은 영역의 기존 페이지를 복사**하고 `#contents` 안만 바꾼다.
- 헤더와 푸터는 공통 파일이 넣어 준다. 새로 만들거나 고치지 않는다.
- `<title>`은 `STANDARD_V3 | 페이지명`
- 들여쓰기는 탭. 영역은 주석으로 감싼다: `<!-- 영역명 -->` … `<!-- // 영역명 -->`

## 10. 클래스 규칙

이름 방식이 섞여 있다. 통일하려 하지 말고 **옆에 있는 코드의 방식을 따른다.**

- 영역-요소: `odr-head`, `cart-item` / 그 하위: `odr-head__title`, `pay-opt__qty`
- 상품 정보 계열: `gdsTitle-brd`, `gdsPrice-prc`
- 박스 계열: `payBx-price`, `payBx-btns`

### 10-1. 공통

| 클래스 | 용도 |
|---|---|
| `sp-tx` / `sp-bg` / `sp-bgc` | 포인트 컬러 글자 / 배경 / 배경색 (2장) |
| `.wrap`의 `std-round` / `std-rectangle` / `std-dim` | 모서리 라운드 / 썸네일 3:4 / 썸네일 회색 막. 사이트 공통 설정 (1장) |
| `ir` | 화면에 안 보이는 스크린리더용 글자 |
| `btn` + 크기, 색 | 1장 표 |
| `chk sd` | 체크박스, 라디오 |
| `ptxt` / `ptxt sd` / `ptxt error` | 입력창. 지우기 버튼은 안쪽 `button.del`, 라벨이 안 보이면 `label.ir` |
| `slt sd`, `qty sd` | 셀렉트, 수량 |
| `prc rd` | 할인 금액(빨강) |

버튼 글자는 `<em>`으로 감싼다.

```html
<button type="button" class="btn pg sp"><em>구매하기</em></button>
```

### 10-2. 상품 카드 (목록, 추천상품)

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

- `img.sub-trans`: 보조 이미지(마우스오버용으로 추정). 없으면 생략.
- 품절: `span.img` 앞에 `<span class="state"><em>일시품절</em></span>`
- Figma `08.Product Unit`과의 대조는 styleguide.md에서 한다.
- 썸네일 비율(1:1 / 3:4)과 모서리(라운드 / 사각)는 `.wrap`의 `std-rectangle`, `std-round`로 바뀐다(1장).

### 10-3. 장바구니 (`odr`)

- 틀: `odr-wrap` > `odr-cont`(왼쪽) + `odr-fixed` > `odr-fixed-contain`(오른쪽 고정)
- 제목과 단계: `odr-head` > `odr-head__title` > `h2` + `dl.odr-head__process`(현재 단계 `aria-current="page"`)
- 목록: `odr-base` > `cart-all`(전체선택) + `ul.cart-group` > `li` + `cart-noti` > `ntcLst`(유의사항)
- 상품: `cart-item` > `pay-gds`(상품정보) + `pay-opt`(옵션, 반복)
- 옵션 한 줄: `pay-opt__info` `pay-opt__qty` `pay-opt__price` `pay-opt__quick`(바로구매) `pay-opt__del`(삭제)
- 묶음 합계: `pay-btm-cost` > `row` (숫자 `b`, 기호 `i`, 합계 `strong`)
- 결제금액: `payBx` > `dl.payBx-price`(`dd.total` 합계, `dd.save` 적립) + `payBx-btns`
- 추천상품: `odr-product` > `h3` + 상품 카드

#### 상품 케이스 (2026-12-22)

상품 한 개는 서로 독립인 네 가지로 정한다. 겹칠 수 있다(예: 세트 + 예약 + 사은품).

| 구분 | 값 | 장바구니 화면 |
|---|---|---|
| 구성 | 단일 | "단일상품". 고를 옵션이 없어 **옵션 변경 버튼이 없다** |
| | 옵션 | `옵션값 \| 옵션명 : 옵션값` |
| | 세트 (옵션상품 + 옵션상품) | `구성품명-구성품옵션명`을 한 줄씩. 옵션변경 팝업은 구성품마다 선택 1개 |
| 판매 방식 | 일반 / 예약 | 예약은 "예약상품 + 출고 예정일" |
| | 디지털 | **배송지 없이 바로 구매**. 출고예정일·배송비·배송 안내 없음. 화면은 케이스 디자인을 받은 뒤 만든다 |
| 재고 상태 | 판매중 | 재고 5개 미만이면 "N개 남음" + "가능수량 : N개", 수량은 재고까지만 |
| | 일시품절 / 품절 | 둘 다 구매 불가. 체크박스 비활성, 수량·가격 없음, 버튼은 옵션 변경(단일상품은 없음) + 재입고 알림 + 추천상품 보기. 옵션이 모두 품절이면 썸네일 아래에 상태 띠 |
| 추가 정보 | 각인 / 사은품 / 포장지 | 있는 것만 각인 → 사은품 → 포장지 순서로 |

- 선택적으로 노출되는 정보 8가지(있을 때만 보인다): 각인, 사은품, 포장지, 배송안내(판매자가 입력한 배송 메세지), 남은수량, N+M 프로모션, 가능수량, 프로모션. 케이스 확인의 "담긴 상품 모든 상태보기"에서 한 상품으로 본다.
- 화면 상태는 `odr-wrap`에 붙인다: `is-empty` 빈 장바구니, `is-guest` 로그인 전, `is-promo` 프로모션 코드 사용. 모두 `[신규]`
- 빈 장바구니: 로그인 전에는 띠배너와 "로그인 후 장바구니를 확인하세요."가 있고 로그인 후에는 없다. 결제금액 박스는 PC에만, 홈으로·로그인 버튼은 모바일에만 있다.
- 배송비 문구는 주문금액을 펼쳤을 때만 보인다. 무료배송이거나 선택한 상품이 없으면 문구가 없다. (Figma 장바구니 `각 케이스별 펼쳤을때`)

| 배송비 종류 | 문구 | 클래스 |
|---|---|---|
| 조건부 무료배송 | `{3}만원 이상 무료배송` | `pay-btm-cost__free` |
| 유료배송 | 배송비 절약상품 보기 (밑줄 링크) | `pay-btm-cost__more` |
| 개별단위 배송 | `{N}개마다 배송비 부과` | `pay-btm-cost__free` |

- "할인" 줄은 **받은 쿠폰이 적용됐을 때**(또는 프로모션 코드를 썼을 때) 나온다. 없으면 줄을 빼고, 선택한 상품이 없으면 0원으로 보여 준다. **품절·일시품절**은 살 수 없어 할인할 금액이 없다: 받은 쿠폰이 없으면 줄을 빼고, 있으면 `할인 0원`. 미리보기는 쿠폰을 받으면 그 상품에 바로 적용한다(20% 쿠폰 최대 20,000원, 무료배송 쿠폰은 배송비만큼).
- **가격 표기 정책** (2026-12-22 디자이너 전달. 계산식은 아직 받지 않았으니 임의로 만들지 않는다)
  - 판매가와 할인가 중 **낮은 금액**을 보여 준다. 할인이 없으면 판매가, 할인 프로모션이 적용되면 할인가.
  - 할인 종류: 할인가 / 상품쿠폰가 / 중복쿠폰가 / 임직원가 / 세트가
  - 장바구니 가격 앞 글자(`pay-opt__price` > `txt`)는 할인 종류 이름을 **하나만** 붙인다: `할인가` `상품쿠폰가` `중복쿠폰가` `임직원가` `세트가`. 할인이 없으면 글자 없이 판매가만. 시안의 "쿠폰 혜택가"는 이 자리를 뜻하는 예시 글자이므로 화면에 쓰지 않는다.
  - 미리보기의 가격은 판매가 × 수량 그대로다. 쿠폰 할인은 주문금액의 "할인" 줄에서만 뺀다.
- 모바일(767 이하) 팝업은 **바텀 레이어**다(Figma `팝업케이스 375`). 위 모서리 16(라운드 설정 20), 제목 18/26 가운데(시안은 왼쪽이지만 PC와 같이 가운데로 결정, 2026-12-22), X 28, 좌우 여백 16, 버튼 48, 선택창 42. 내용이 길면 가운데만 스크롤하고 위 40은 비운다.
- 옵션 변경 팝업은 상품에 맞게 바뀐다: 옵션 = 글자 목록, 세트 = 구성 그룹명 + 상품 목록, 사은품·포장지가 있으면 그 아래에 그림 목록이 하나씩 더 붙는다. (Figma `옵션변경_세트상품` `옵션변경_사은품` `옵션변경_포장지`, 5139:11333) 폭 480, 선택창 48, 목록 한 줄 높이는 세트 118 / 사은품·포장지 72(이름이 두 줄인 사은품 78). 품절 줄은 글자 `#B1B3B8`, 그림 50%.
- 프로모션 할인은 최종 할인금액에 더하고, 묶음마다 상품금액 비율로 나눠 "할인" 줄에 보여 준다(미리보기에서 정한 계산. 실제 계산은 개발에서 확인).
- 모든 조건은 `cart_rwd.html` 맨 아래 `<template>` 틀에 `[조건]` 주석으로 적혀 있다.

#### 미리보기용 상품 데이터와 담기 (실서버에 올리지 않음)

| 파일 | 하는 일 |
|---|---|
| `common-claude/js/pv_products.js` | 예시 상품 데이터 + 담기 저장(`pvCart`). 메인·상품상세·장바구니가 같이 읽는다. 담기는 `pvCart.add('상품 id', { opt: ['블랙', 'S'], qty: 2 })`. 방금 담은 상품이 맨 위로 온다. 이 브라우저에만 저장된다 |
| `cart-claude/js/cart_rwd_case.js` | 데이터로 장바구니를 그린다. 왼쪽 아래 **케이스 확인** 패널(끌어서 옮기기, 제목 줄 두 번 누르면 처음 자리). 추가하거나 바꾼 상품은 3초 동안 분홍색 막으로 표시 |
| `cart-claude/css/cart_rwd_case.css` | 케이스 확인 패널 모양 |

### 10-4. 주문서, 로그인

- 주문서: `odrBx` > `odrBx-title` > `h3` + `odrBx-cont`. 주문자, 배송지, 할인, 결제수단 등 섹션마다 반복한다.
- 로그인: `mem-wrap` > `h2` + `mb-log` > `ptxt`(아이디, 비밀번호)

### 10-5. 상품상세 (`gds`)

- `gds-head`(경로) + `gds-grid` > `gds-visual`(이미지) + `gds-aside`(구매정보)
- 모양 변경은 클래스를 덧붙인다: `type-b`, `tp-a` / `tp-b` / `tp-c`, `el-zoom`, `anchor`

### 10-6. 메인 (`main`)

근거: 실서버 `main.html`, `main.css` + 패션 메인 반응형 작업(`main-claude/`, 2026-12-17, Figma 1920 / 960 / 375 시안).

#### 틀과 코너 교체

- 관리자가 모듈을 조합하는 화면이다. 모듈 하나를 **코너**라고 부른다.
- 코너 하나는 아래 틀 하나다. 코너마다 `data-anchor="module_{순서}"`를 붙인다.

```html
<!-- 코너 이름 -->
<div class="area_lv1" data-anchor="module_2">
	<div class="mnBx" data-bg="false">
		<div class="mnBx-title">
			<div class="mnBx-wrap">
				<div class="mnBx-title__head"><h3>제목</h3></div>
				<!-- module-title (관리자 편집 UI, 그대로 둔다) -->
			</div>
		</div>
		<div class="mnBx-cont">
			<div class="mnBx-wrap">…코너 내용…</div>
		</div>
	</div>
</div>
<!--// 코너 이름 -->
```

- **코너는 언제든 다른 형태로 바뀐다.** 그래서:
  - 한 코너의 CSS가 다른 코너에 기대지 않는다. 앞뒤 코너를 가리키는 선택자를 쓰지 않는다. (`data-anchor`로 고르는 것은 코너 간격뿐)
  - 화살표, 진행 막대 같은 조작 버튼도 그 코너 안(`.swiper-control`)에 둔다.
  - 화면 끝까지 꽉 차는 코너는 `mnBx-wrap.wide`를 쓴다(메인 배너, 띠배너 등).
- 기존 모듈: 자율배너(6종), 쇼핑상품, 띠배너, 바로가기, 기획전, 동영상. **먼저 이 모듈로 가능한지 확인**하고, 안 되면 `[신규]`로 만든다.
- `module-add`, `module-edit`, `module-title`, `module-txt`는 관리자 편집 UI다. 지우거나 디자인 요소로 쓰지 않는다.

#### 코너 목록 (패션 메인 기준)

| 코너 | 실서버 모듈 | 클래스 | 신규 |
|---|---|---|---|
| 메인 배너 | 자율배너 Swiper | `visual-banner tp-peek` (`.wide`) + `indicator-bar` | `tp-peek`, `visual-txt__brd`, `indicator-bar` |
| 카테고리 바로가기 | 바로가기 | `visual-quick style-text` | — |
| MD 추천 | Swiper 그룹 쇼핑상품 | 칩 탭 `mnTabs[data-style='line']` + `swiper tp-peek` + 상품 카드 | `tp-peek` |
| 브랜드 특가 | 기획전 상품형 | `visual-banner expand-gds n3` + `gdsList ssd` | `visual-txt__logo` |
| 띠배너 | 띠배너 | `visual-band` (`.wide`) | 모바일 `indicator-dot` |
| 장바구니 인기 | 쇼핑상품 목록형 | `gdsList tp-grid` + `btn-more` | `tp-grid`, `tb-only`, `btn-more` |
| 패션 스타일 | 없음 | 썸네일 칩 탭 `mnTabs tp-thumb` + `visual-shorts` | 코너 전체 |
| 품절 임박 | Swiper 그룹 쇼핑상품 | 글자 탭 `mnTabs[data-style='text'] tp-side` + `swiper tp-peek` | `tp-side` |
| 브랜드 추천 | 기획전 단일형 | `visual-banner expand-single` | — |
| 단독 상품 | 쇼핑상품 Swiper | `swiper tp-grid-mo` | `tp-grid-mo` |

#### 화면 폭별 공통 값

분기점은 4장(PC 1024 이상 / 태블릿 600~1023 / 모바일 599 이하).

| 항목 | PC | 태블릿 | 모바일 |
|---|---|---|---|
| 본문 좌우 여백 | 24 (본문 1420) | 20 | 16 |
| 코너 사이 간격 | 120 | **90** | **90** |
| 메인 배너 → 바로가기 | 60 | **70** | **70** |
| 바로가기 → 다음 코너 | 120 | **80** | **80** |
| 코너 제목 (크기/줄간격) | 32/44 | 28/40 | 20/28 |
| 제목 아래 간격 | 32 | 24 | 20 |
| 마지막 코너 아래 여백 | 120 | 80 | 60 |
| 제목 옆 화살표 | 보임 | 숨김 (손으로 밀어 넘김) | 숨김 |

- 코너 간격은 `.area_lv1 + .area_lv1`에 준다. 바로가기 위아래만 `data-anchor`로 따로 준다. (태블릿·모바일 값은 2026-12-17 디자이너 확인)
- 가로로 넘기는 목록은 태블릿·모바일에서 **화면 끝까지** 이어 보이게 한다(본문 여백만큼 바깥으로 넓힘).

#### 코너별 반응형 동작

| 코너 | PC | 태블릿 | 모바일 |
|---|---|---|---|
| 메인 배너 | 여러 장 이어 보기, 아래 진행 막대 + 화살표 + 재생/정지 | 한 장 420 폭, 이어 보기 | 한 장 꽉 차게(375:438), 진행 막대·재생 버튼은 배너 안 흰색, 화살표 없음 |
| 카테고리 | 10개 한 줄 | 한 줄 밀어 보기 | 5개씩 2줄 |
| MD 추천·품절 임박 | 4개 + 다음 상품 일부 | 카드 280 폭 | 카드 150 폭 |
| 브랜드 특가 | 3개 | 380 폭 밀어 보기 | 310 폭 밀어 보기 |
| 장바구니 인기 | 4열 2줄 | 3열 3줄 (`tb-only` 보임) | 2열 4줄 |
| 패션 스타일 | 영상 위에 상품 카드 겹침 | 340 폭 밀어 보기 | 2열, 상품 정보는 영상 아래 |
| 브랜드 추천 | 배너 왼쪽 + 상품 오른쪽 | 배너 위 + 상품 아래 | 배너 위 + 상품 아래 |
| 단독 상품 | 4개 밀어 보기 | 340 폭 밀어 보기 | 2열 목록 |

#### 상품 카드 (메인)

구조는 10-2장 그대로. 메인에서 쓰는 값:

- 썸네일 모서리 **4**(사각 기본, 2026-12-17 결정). 라운드는 실서버 값. 비율은 `std-rectangle`(3:4) / 기본 1:1을 따른다.
- 브랜드 15/22 Medium `#181A1D`, 상품명 15/22 `#54565B` 두 줄 말줄임, 할인율·판매가 16/24 Pretendard 600(할인율 `sp-tx`), 정상가 14/20 `#74767C` 취소선, 태그 11/14, 별점 12/16.
- 순위 표시는 `gdImg` 안 `span.best`(왼쪽 위 28×28, 흰색 70% 막). 모서리는 사각 4 / 라운드 8(2026-12-22).
- 찜 `button.sp-wish`: 28px 하트(영상 카드 위는 24px 흰 선). 누르면 `aria-pressed="true"`가 되고 Heart Fill 모양을 **브랜드 컬러**로 채운다(2026-12-21 결정). 모양은 svg를 마스크로 쓰고 색은 테마 색을 넣는다.
- 할인율 색은 코너마다 다르게 하지 않는다. 모두 포인트색(`sp-tx`).

#### 탭

| 탭 | 클래스 | 모양 | 라운드 설정 |
|---|---|---|---|
| 칩 탭 | `gtTabs mnTabs` + `data-style="line"` | 알약형(모서리 999) | 10 |
| 썸네일 칩 탭 | 위 + `tp-thumb`, 버튼 안 `span.thumb` + 글자 | 알약형, styleguide 6-1 | 10 |
| 글자 탭 | `gtTabs mnTabs` + `data-style="text"` | 선택 글자 아래 2px 선 | — |

- PC에서 글자 탭을 제목 오른쪽에 두려면 `tp-side`를 더한다.
- 태블릿·모바일에서 탭은 한 줄로 두고 옆으로 밀어 본다.
- 탭 동작은 `gtTabs`(`data-tabs='{"panel":"…"}'`), 패널은 `mnPannel`. 버튼에 `role="tab"` `aria-controls` `aria-selected`.

#### 슬라이드

- 실서버 Swiper 3.4.2가 움직이도록 `.swiper[data-slider]` > `.swiper-container` > `ul` > `li.swiper-slide` 구조와 `data-slider` 값을 넣는다.
- 슬라이드 한 장의 폭은 CSS로 정하고 `data-slider`는 `"view":"auto"`로 둔다. (❓ 실서버 Swiper 설정에서 되는지 개발 확인 필요)
- 조작 버튼은 `.swiper-control` > `.btn-swipe`(이전/다음), `.indicator`(재생/정지, 쪽 번호).

#### 미리보기 전용 (실서버에 올리지 않음)

| 무엇 | 파일 | 이유 |
|---|---|---|
| `is-scroll`, `bleed` | `main_rwd_preview.js`가 붙임 | Swiper 대신 가로 스크롤로 비슷하게 움직이게 함 |
| 라운드/비율/막 바꾸기 버튼(`pv-switch`) | preview css·js | 사이트 설정을 시험하는 용도. 지금은 화면에 안 보이고 **관리자 > 사이트 설정**에서 바꾼다(2026-12-23). 고르면 이 브라우저에 먼저 적용되고, "모두에게 적용"을 누르면 서버 `/server/api/site.js`가 `common-claude/site.json`에 커밋한다. 암호는 묻지 않기로 했다(2026-12-23 디자이너 결정, 관리자 주소를 아는 누구나 바꿀 수 있음). 모든 화면은 `pv_point.js`가 이 파일을 읽어 맞춘다 |
| 상단 메뉴 이름(`pv_gnb.js`) | `common-claude/js/pv_gnb.js`, `common-claude/gnb.json` | **관리자 > GNB 메뉴 관리**에서 저장한 대·중·소카테고리와 쇼핑 메뉴로 패션 메인과 장바구니의 PC 메뉴를 다시 그린다(2026-12-23). 종합몰 메인은 **전체 카테고리(`hd-mega`)만** 바뀌고 상단 서비스 메뉴(오늘끝딜 등)와 쇼핑 메뉴는 HTML 그대로다. 저장은 서버 `/server/api/gnb.js`가 하고 암호는 묻지 않는다. 저장한 적이 없으면 HTML의 예시 이름 그대로 나온다. 마크업은 `main_rwd.html`의 예시(`gnb`, `hd-sub`, `hd-mega`)와 같다. 실서버는 공통 헤더가 카테고리 데이터를 넣는다 |
| 로고·모바일 홈 버튼·메인 배너 연결(`pv_flow.js`) | `common-claude/js/pv_flow.js`, `common-claude/flow.json` | **관리자 > 페이지·링크 > 연결도 보기**에서 저장한 운영 중 플로우의 연결을 메인과 장바구니에 적용한다. 레이아웃, 특화매장, 자유 링크는 저장만 되고 화면에는 아직 쓰이지 않는다. 실서버 반영 금지 |
| 모바일 헤더·푸터(`mo-head type-main`, `mo-foot`), `pc-only` / `mo-only` | preview css | 헤더·푸터는 공통 파일이 넣는다 |
| Claude 수정 요청 도구(`ced-*`: 아래 도구 막대, 번호, 말풍선) | `main_rwd_editor.css`·`main_rwd_editor.js` | **지금은 숨김**(2026-12-23 디자이너 요청. `main_rwd_editor.js`의 `HIDDEN`을 `false`로 바꾸면 다시 보인다). 요소(링크·버튼·제목·이미지·영역)를 골라 바꿀 내용을 적는 도구. **고르기는 처음에 꺼져 있고 화살표 아이콘을 눌러야 켜진다**(꺼져 있으면 링크·버튼이 평소처럼 눌림, 2026-12-22). 도구 막대와 "AI로 수정하기" 버튼은 끌어서 옮길 수 있고 자리를 기억한다(왼쪽 점 손잡이를 두 번 누르면 처음 자리). 도구는 고르기·빼기·보내기·닫기만 둔다(펜·도형·글자는 쓰지 않기로 함, 2026-12-18). 번호를 누르면 번호 동그라미가 넓어지며 안에 X(빼기) 버튼이 보인다. 고르기와 빼기 사이의 **사이트 설정**을 누르면 도구 막대 위로 모서리·썸네일 비율·썸네일 막 설정이 펼쳐진다(미리보기 스크립트의 `.pv-switch` 줄을 옮겨 쓰고, 예전 왼쪽 아래 검은 패널은 숨김). 보내기는 중간 서버 `/server/api/claude-edit.js`(Vercel 프로젝트 `std-rwd-claude-edit`, 주소 `https://std-rwd-claude-edit.vercel.app/api/claude-edit`)를 거쳐 Claude에게 가고, 받은 HTML·CSS는 미리보기에만 적용된다(새로고침하면 원래대로, 되돌리기 있음). API 키·암호·워크스페이스 ID는 Vercel 환경 변수 `ANTHROPIC_API_KEY`, `EDIT_PASSCODE`, `ANTHROPIC_WORKSPACE_ID`에만 둔다. **저장**을 누르면 `/server/api/save.js`가 미리보기에 적용된 수정을 GitHub의 `main_rwd.html`(고른 요소 자리만 교체)과 `main_rwd_new.css`(맨 끝에 `[신규] Claude 수정 저장 날짜` 묶음으로 추가)에 커밋하고 gh-pages도 함께 올린다. GitHub 토큰은 Vercel 환경 변수 `GITHUB_TOKEN`에만 둔다. 도구 막대의 **기록**(시계 아이콘)은 `/server/api/history.js`로 수정 도구가 저장한 기록을 보여 주고, 저장 하나만 골라 되돌린다(그 저장이 바꾼 줄만 원래대로, 되돌린 것도 `Revert: 커밋번호`가 적힌 기록으로 남음. 같은 자리를 나중에 다시 고쳤으면 되돌리지 않는다). `main_rwd_editor.css`·`.js`를 고치면 `main_rwd.html`의 두 링크 끝 `?v=날짜시각`도 함께 올린다(GitHub Pages가 파일을 10분간 브라우저에 남겨 두어, 안 바꾸면 예전 도구가 보인다). Vercel 프로젝트는 GitHub 저장소와 연결되어 main에 올라갈 때마다 서버가 자동으로 다시 배포된다(Root Directory는 `server`여야 한다. `.`이면 서버가 사라져 보내기가 "Failed to fetch"로 실패한다). Claude에게는 화면이 아닌 파일 원본 HTML을 보내 미리보기 전용 클래스(`is-scroll`, `bleed` 등)가 저장되지 않게 한다. Claude는 고른 요소 하나만 바꾸므로, 형제·부모까지 바꿔야 하는 요청은 말풍선의 ↑(상위 요소로 넓히기)로 범위를 넓혀 보낸다. |

#### 종합몰 메인 (`main2_rwd.html`, 2026-12-22)

- 패션 메인을 대신하는 것이 아니라 **따로 하나 더 있는 메인**이다. 버튼·상품 카드·브랜드 컬러·모서리·비율 설정은 같은 스타일가이드를 쓴다.
- CSS는 `main_rwd_new.css` 다음에 `main2_rwd_new.css`를 부른다(순서를 바꾸지 않는다). 패션 메인의 신규 스타일을 고치면 이 메인도 함께 바뀐다.
- 헤더(전체 카테고리, 2차 메뉴, 검색, 최근 본 상품), 하단 바, TOP 버튼은 `main2_rwd_preview.css`·`.js`에 있는 **미리보기 전용**이다. 실서버는 공통 헤더 파일이 넣는다.
- "오늘만 이 가격"(`tp-deal`)은 끝까지 넘기면 처음 상품으로 이어지는 무한 루프다(2026-12-22 결정). `data-slider`에 `"loop":true`를 넣었다. 미리보기는 앞뒤 복사본으로 흉내 낸다. 태블릿은 위아래 2줄이라 Swiper 3.4.2의 loop와 여러 줄 배치를 함께 쓸 수 있는지 개발 확인이 필요하다.
- 헤더 시안 변경(2026-12-22): 화면을 내리면 헤더가 한 줄(폭 1452, 높이 64, 라운드 12, 안쪽 여백 28)로 줄고 전체 카테고리 버튼·로고·아이콘만 남는다. 전체 카테고리 펼침은 세로 구분선을 빼고 높이는 내용에 맞춘다(안쪽 여백 20, 소카테고리 글자 `#74767C`, 배너 라운드 12). 실서버는 공통 헤더에 반영한다.
- 라운드 설정이면 칩 탭 모서리는 시안(알약형)이 아니라 스타일가이드 값 10을 따른다.
- 이미지는 `main-claude/img/m2/` → 실서버 `/fo/images/main/`.
- "AI로 수정하기" 도구를 패션 메인과 같이 쓴다(2026-12-22). 이 페이지에서 저장하면 `main2_rwd.html`과 `main2_rwd_new.css`에만 들어가고, 링크와 저장 기록도 페이지별로 나뉜다. 저장할 수 있는 페이지는 `server/lib/github.js`와 `main_rwd_editor.js`의 `PAGES`에 적는다.
- 건강 세트 01~05와 행사 탭 6개는 키워드별 예시 상품이 HTML에 들어 있다(2026-12-22). `img/m2/gd_*.jpg` 26장은 Unsplash 무료 사진(unsplash.com/license)으로 **예시용**이다. 상품명·브랜드명·가격도 예시이니 실서버에서는 실제 상품 데이터로 바꾼다.

- 실서버에 옮길 것은 `main_rwd_new.css`(→ `main.scss`)와 HTML의 `#contents` 안뿐이다. 이미지 경로 `../img/`는 `/fo/images/main/`으로 바꾼다.

### 10-7. 팝업(레이어)

파일을 따로 만들고, 여는 버튼에 `data-owns="팝업 이름"`을 적는다. 이름은 `lyr_{영역}_{내용}` (예: `lyr_pay_option`).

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

## 11. 접근성 (기존 수준 유지)

- 모든 `img`에 `alt`, 장식 이미지는 `alt=""`
- 모든 `button`에 `type="button"`, 아이콘 버튼에는 `aria-label`
- 체크박스는 `input` + `label for` 연결
- 레이어를 여는 버튼은 `aria-haspopup="dialog"`, 켜고 끄는 버튼은 `aria-pressed`
- 탭은 `role="tab"`, `aria-controls`, `aria-selected`
- 할인율, 판매가처럼 숫자만 보이는 곳에는 `ir`로 설명을 넣는다

## 12. JS 규칙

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

### 이미 있는 기능 (직접 만들지 않는다)

| 기능 | 이름 |
|---|---|
| 탭 | `gtTabs` (`data-tabs`) |
| 슬라이드 | `swiper` (`data-slider`) |
| 레이어 열기/닫기 | `openLyr('dim', 1, this)` / `closeLyr` |
| 수량 | `setPlus`, `setMinus` |
| 찜 | `wishBtns` |
| 아코디언 / 펼침 | `fn_accordion` / `toggleCont` |
| 앵커 이동 | `idxAnchor` |
| 입력 지우기 / 비밀번호 보기 | `fn_inpClear` / `fn_psw` |
| 글자 수 제한 | `limitText` |
| 천 단위 콤마 | `comma` |
| 툴팁 / 드롭다운 | `fn_tool_tip` / `fn_listbox` |

- 탭, 슬라이드, 레이어 외의 기능은 `cmUI.js`(`/fo/js/common/module/`)에 있다. 사용법은 파일에서 확인한다.
- Swiper가 실행 중에 붙이는 클래스(`swiper-slide-active`, `swiper-container-horizontal` 등)는 HTML에 쓰지 않는다.

## 13. 작업 순서

1. **확인**: Figma 프레임, 들어갈 파일 위치, 참고할 기존 페이지, 필요한 상태. 없는 것만 한 번에 질문한다.
2. **대조**: 디자인을 기존 클래스와 짝지어 재사용할 것과 새로 만들 것을 나눈다. (styleguide.md의 상태 칸 ✅/🔶/🆕 참고)
3. **작성**: 기존 구조로 만들고 신규 부분에 `[신규]` 주석을 단다.
4. **검증**: 브라우저로 열어 Figma와 비교하고 버튼 동작을 확인한다.
5. **보고**: 만든 파일 / 재사용한 클래스 / 신규 클래스와 이유 / SCSS·JS에 반영할 부분 / 확인 못 한 것

### 미리보기 파일 나누기

| 파일 | 내용 | 실서버 |
|---|---|---|
| `{페이지}_preview.css` | 실서버 CSS를 흉내 낸 코드(미리보기용) | ❌ 올리면 안 됨. 파일 맨 위에 표시 |
| `{페이지}_new.css` | `[신규]` 스타일만 | ⭕ SCSS에 옮길 대상 |

- 신규 CSS의 이미지 경로는 실서버에서 `/fo/images/{영역}/`로 바꿔야 한다. 보고에 적는다.
  (예: `main_rwd_new.css`의 `../img/ico-heart.svg` → `/fo/images/main/`)

## 14. Figma에서 코드로 옮길 때

- `{ }` 안의 글자는 개발자가 데이터로 바꿀 자리다. 그대로 둔다.
- 오타로 보이는 문구(예: "적립에정금액")는 고치지 말고 알린다.
- 설명에 "❌ 사용하지 마세요"가 적힌 원본 아이콘이 컴포넌트를 거치지 않고 화면에 바로 들어가 있으면 알린다. (아이콘 자체를 쓰지 말라는 뜻이 아니다)
- Figma 폰트와 실서버 폰트가 다르면(3장) 실서버 방식으로 만들고 차이를 알린다.

---

## 15. 미확인 (추측하지 말고 확인할 것)

확인되면 지우고 위 규칙에 옮긴다.

- [ ] SCSS 빌드 방법(도구와 명령). `/fo/sass/`가 최신 원본이 맞는지 퍼블리셔에게 확인
- [ ] 소스 저장소(Git 등)와 작업 파일을 전달하는 방법
- [ ] 마이페이지(`mys`), 상품 목록, 주문완료의 구조
- [ ] 모바일(`/mo/`)의 클래스와 화면 규칙
- [ ] 지원 브라우저 범위. 실서버 CSS가 `aspect-ratio`, `:has()`를 쓰고 있어 IE는 지원하지 않는 것으로 보인다. 정확한 범위는 확인 필요
- [ ] 관리자 설정 패널(`std-control`, `open_std`)이 `.wrap`에 `std-*` 클래스를 붙이는지 (패널 JS를 받지 못함)
- [ ] `odr`·`pay` CSS의 `std-round` 규칙 (`payBx`, `pay-btm-cost`, `promoBx` 같은 장바구니 박스가 라운드일 때 바뀌는지)
- [ ] 1부 5장의 `[신규]` 클래스가 실서버에 반영됐는지

---

## 16. 확인 대기 중인 안

아직 정해지지 않은 작업 방법. 확인이 끝나면 위 규칙(1부 또는 10장)으로 옮기고 여기서 지운다.

- 현재 없음. (썸네일 비율·모서리 설정은 실서버 확인 후 1장으로 옮김, 2026-12-16)
