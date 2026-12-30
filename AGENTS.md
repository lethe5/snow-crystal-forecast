# 눈 결정 예측 개발 안내

한국어로 소통한다. 사용자가 지역과 시각을 고르면 공개 예보에서 기온과 습도를 자동으로 받아 눈 결정의 유형을 추정하는 웹사이트다. 기상 수치를 직접 입력할 필요가 없도록 하고, 흑백의 간결한 화면과 펜촉으로 그린 듯한 결정 삽화를 유지한다.

## 주소와 작업 기준

| 용도 | 주소 |
| --- | --- |
| 운영 사이트 | [GitHub Pages](https://lethe5.github.io/snow-crystal-forecast/) |
| 소스 | [lethe5/snow-crystal-forecast](https://github.com/lethe5/snow-crystal-forecast) · 기본 브랜치 `main` |
| 자동 수집·배포 | [GitHub Actions · Snow forecast](https://github.com/lethe5/snow-crystal-forecast/actions/workflows/pages.yml) |
| 최근 배포 정보 | [latest.json](https://lethe5.github.io/snow-crystal-forecast/latest.json) |
| 지역 예보 예시 | [서울 37.57, 126.98](https://lethe5.github.io/snow-crystal-forecast/data/37.57_126.98.json) |
| 로컬 미리보기 | http://127.0.0.1:48351/ |

GitHub Pages가 `site/`를 정적 파일로 제공한다. 기상청 수집은 GitHub Actions에서 실행한다. 별도로 운영하는 웹 서버 프로세스나 데이터베이스는 없다. 아래 경로는 모두 저장소 루트 기준이다.

작업 전에 `git status --short --branch`와 `git remote get-url origin`을 확인하고 기존 변경을 보존한다. 새 환경에서 소스를 받을 때는 `git clone https://github.com/lethe5/snow-crystal-forecast.git`을 실행한 뒤 `snow-crystal-forecast` 폴더로 이동한다.

## 기능별 파일

| 변경할 기능 | 먼저 읽을 파일과 함수 |
| --- | --- |
| 화면 구조, CSS, 글꼴, 설명 문구 | `site/index.html` · CSS와 글꼴이 내장되어 있어 큰 글꼴 데이터는 편집 범위에서 제외한다. |
| 지역 검색, 시간 선택, 주간 예보, 하단 출처 | `site/app.js`의 `choosePlace`, `pickHour`, `displayWeek`, `choose`, `requestData` |
| 결정 그림과 도감 | `site/ink.js`의 `inkPlate`, `site/model.js`의 `kinds`, `site/app.js`의 `showAtlas` |
| 기온·습도 처리, 과포화도, 결정 분류 | `site/model.js`의 `sourceUrl`, `analyse`, `iceExcess`, `growthLayer`, `habit`, `vaporTransfer`, `forecastProfile`, `candidates`, `refinements`, `descent` |
| 기상청 자료 선택과 결합 | `site/kma.js`의 `localData`, `blendKma`, `kmaOnly`, `sourceDetails` |
| 전국 수집과 지역 좌표 | `scripts/collect.cjs`, `scripts/points.json` |
| 지상 실황·예보, KIM 상층, 레윈존데 해석 | `scripts/kma-surface.js`, `scripts/kma-upper.cjs`, `scripts/kma-sonde.cjs` |
| 배포 파일 생성과 직전 자료 복구 | `scripts/assemble.cjs` · 운영 URL을 이전 자료 조회에도 사용하므로 사이트 이전 시 함께 수정한다. |
| 사용량 검사, 응답 형식 점검, 배포 | `scripts/budget.cjs`, `scripts/check-formats.cjs`, `.github/workflows/pages.yml` |

- 브라우저 스크립트는 전역 변수를 공유한다. `ink.js` → `model.js` → `kma.js` → `app.js` 순서를 유지한다. Pages가 하위 경로에서 열리므로 사이트 내부 링크와 파일 요청은 상대 경로를 사용한다.
- 지역을 추가하면 `site/app.js`의 `cities`·`districts`와 `scripts/points.json`을 함께 확인한다. 도시 순서가 바뀌면 브라우저의 저장 지역과 캐시 인덱스도 바뀐다.
- [Hueholt 등(2022)의 성장 도표](https://doi.org/10.1175/BAMS-D-21-0271.1)와 [공개 경계 자료](https://osf.io/g9vzj/)를 적용한다. `growthLayer`에서 두 자료의 습도 기준을 구분하고, `habit`에는 반올림 전 얼음 기준 과포화도(%)를 전달한다. `profileLevel`은 지형 위 영상층도 낙하 조건용으로 유지한다. `forecastProfile`에서 McSnow 식 4의 수증기 이동 항과 연속된 층의 고도 간격을 반영한다. `shape`는 주된 성장 구역이며 화면은 `candidates`가 나눈 비중과 선택한 그림의 기여층을 사용한다. 기둥과 짧은 기둥은 합쳐 표시한다. 비중은 지상 관측 확률이 아니다. 그림 출처는 결정 도감 하단에, 분류와 계산의 출처는 예측 원리 안에 접어 둔다. ‘결정 도감’, ‘예측 원리’, ‘눈송이가 내려오는 동안’에서는 설명문을 ‘~습니다’체로 통일한다. `fallExamples`는 `descent`에서 확인한 변화만 별도 예시로 제시한다. `inkDescent`의 점선은 작아지기 전 윤곽이며 변화량은 정량 예측값이 아니다.

## 기상 자료와 표시 원칙

1. [기상청 API허브](https://apihub.kma.go.kr/)의 실황, 초단기, 단기 순으로 지상 자료를 우선 적용한다. 해당 지역과 시각에 자료가 없을 때는 브라우저가 [Open-Meteo의 ECMWF IFS](https://open-meteo.com/en/docs/ecmwf-api) 예보를 사용한다. 지명 검색도 일부 Open-Meteo를 사용한다.
2. 눈이 예보된 시각에는 KIM 상층 자료를 확인한다. 같은 시각에 지형 위 영하의 유효한 층이 2개 이상일 때 사용하며, 고도와 지면 기압은 ECMWF에서 얻는다. KIM은 물 기준, ECMWF는 혼합상 기준 상대습도를 사용하므로 과포화도 환산식을 구분한다. KIM 16개 층의 중간 고도는 IFS의 인접 높이로 보간한다. 구름물·구름얼음·눈 함량과 연직바람은 기본 자료 수집 후 한도 내에서만 요청한다. 레윈존데 관측은 비교용이다.
3. `weatherSources`에서 강설 여부(기상청 실황·초단기예보·단기예보 또는 ECMWF IFS), 지상 기온, 신적설, 상층 기온의 실제 출처를 구분한다. 기상청 신적설은 단기예보에서만 제공하며 강수형태만으로 0 cm를 표시하지 않는다. 하단 출처와 **예측 원리**는 선택 시각에 맞춘다. 눈 결정 모양, 후보별 비중, 낙하 중 변화는 자체 추정으로 표시한다. 강설 표시가 없거나 유효한 과포화 층을 찾지 못하면 그림을 참고용으로 표시한다.
4. `site/latest.json`의 저장소 기본값은 `{"enabled":false}`다. 배포 시 `incoming/part-*.json`을 모아 `site/latest.json`과 `site/data/{위도}_{경도}.json`을 생성한다. 좌표는 소수점 둘째 자리까지 고정한다. 생성된 예보 파일과 원본 응답은 커밋하지 않는다.
5. 시각별 자료는 한국 시간 `YYYY-MM-DDTHH:00`을 키로 쓰고 수집 시각은 Unix 밀리초로 저장한다. 출처가 예상과 다르면 대표 지점까지 거리 8km 이내, 수집 후 12시간 이내, `latest.locations[key] === data.time`, `data.hours[선택시각]`과 `data.upper[선택시각]`을 순서대로 확인한다. `site/kma.js`의 `kmaAges`를 화면과 배포에서 함께 쓴다. 원래 수집 시각에서 4시간이 지나면 해당 자료를 쓰는 시각에 지연 안내를 표시한다. 레윈존데는 수집 후 4시간까지만 사용한다.

## 로컬 실행과 검사

Node.js 22 이상에서 별도 패키지 설치나 번들링 없이 테스트한다. 미리보기는 Python 3의 정적 서버를 사용한다.

```sh
python -m http.server 48351 --bind 127.0.0.1 --directory site
```

새 터미널의 저장소 루트에서 다음 검사를 실행한다. 인증키나 기상청 호출이 필요 없다.

```sh
node --check site/app.js
node --check site/model.js
node --check site/ink.js
node --check site/kma.js
node --check scripts/collect.cjs
node --check scripts/assemble.cjs
node scripts/kma-surface-test.cjs
node scripts/kma-upper-test.cjs
node scripts/kma-sonde-test.cjs
node scripts/test.cjs
node scripts/freshness-test.cjs
node scripts/budget-test.cjs
```

화면을 변경하면 모바일과 데스크톱에서 지역 전환, 시각 선택, 눈 예보와 참고 그림 구분, 출처 표시를 확인한다. 로컬 기본 상태에서는 기상청 파일이 비활성화된다. 기상청 결합은 테스트용 데이터로 검사하거나 배포된 JSON과 화면을 대조한다.

## 자동 갱신과 운영

- 예약은 `23 * * * *` UTC로 한국 시간 매시 23분이다. 최근 90분 안에 수집해 배포까지 성공했으면 정기 수집을 건너뛴다. `main`에 `site/**` 변경을 푸시하거나 **Run workflow**를 실행하면 90분 간격과 관계없이 예산 안에서 수집한다. 수집 코드만 바뀌면 다음 수집 때 반영된다. 문서만 변경하면 별도 배포가 필요 없다.
- 기상청 키는 GitHub의 **Settings → Secrets and variables → Actions → Repository secrets**에 `KMA_AUTH_KEY`로 등록한다. 키 값이나 인증 URL은 채팅, 소스, 로그, 브라우저, 배포 파일에 남기지 않는다. **Run workflow**의 `check_only`는 실제 기상청 요청으로 응답 형식만 검사하며 배포를 생략한다.
- 270개 지점을 4개 그룹에서 수집한다. 그룹별 예산은 재시도 포함 360회와 응답 본문 75MB다. 하루 12회 정기 실행 기준 최대 17,280회·3.6GB다. 수동 실행 전에는 [README.md](./README.md)의 사용량 안내와 최근 Actions 요약을 확인한다. `latest.json`의 `usage`는 해당 회차 집계다.
- 하루 52그룹 한도에서 한국 시간으로 오늘 남은 2시간 구간마다 4그룹을 남긴다. 예산이 부족하면 수동 실행이나 푸시도 수집·배포를 생략한다. 생략 사유는 Actions의 실행 요약에서 확인한다.
- 일부 지점이 누락되면 원래 수집한 지 12시간 이내인 직전 자료를 재사용한다. 신규 지상 자료가 전혀 없으면 이전 배포가 유지된다. 배포 확인 시 Actions의 `deploy` 결과, 공개 `latest.json`, 대상 지역 JSON, 화면의 출처를 함께 확인한다.
