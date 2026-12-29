# 눈 결정 예보

[웹페이지 열기](https://lethe5.github.io/snow-crystal-forecast/)

지역과 시각을 고르면 상층 기온과 얼음 기준 수증기 과포화도로 눈 결정의 유형을 추정합니다. 강설 예보가 없을 때는 참고 그림을 보여 줍니다. 실제 구름 속의 이동 경로, 결빙, 융해와 엉김까지 재현하지는 않습니다.

## 자료와 출처

- [Open-Meteo](https://open-meteo.com/en/docs/ecmwf-api)를 통해 제공되는 [ECMWF IFS 공개 자료](https://www.ecmwf.int/en/forecasts/datasets/open-data)를 가공합니다. 지명 검색의 보조 자료는 GeoNames입니다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Open-Meteo 무료 API는 비상업 용도에 사용합니다.
- 지역 대표 좌표는 국가공간정보포털·공공데이터포털의 [2023년 시군구 경계](https://github.com/KnellBalm/kr-admin-geojson)를 가공한 위치와 주요 도시의 좌표입니다. 행정구역 개편 이후 명칭과 다를 수 있습니다.
- [눈 결정 형태도 해설](https://www.its.caltech.edu/~atomic/snowcrystals/primer/primer-old.htm) 및 [저온 결정 관측 연구](https://journals.ametsoc.org/view/journals/atsc/66/9/2009jas2883.1.xml)를 참고한 교육용 분류입니다. 분류 기준은 웹페이지의 **예측 원리**를 참조하세요.
- Noto Serif KR, Allura 글꼴은 SIL Open Font License 1.1에 따라 사용합니다. 제공 글꼴의 라이선스는 페이지에 포함돼 있습니다.

## 위치

기본값은 서울입니다. 내 위치를 선택하면 브라우저가 허용한 좌표를 소수점 둘째 자리로 반올림해 Open-Meteo에 보냅니다. 관측값을 직접 입력할 필요가 없습니다.

## 기상청 자료와 자동 갱신

1. 저장소 소유자는 Settings → Secrets and variables → Actions → New repository secret에서 `KMA_AUTH_KEY`를 등록합니다. 값은 기상청 API허브에서 발급한 인증키입니다. 소스, 이슈, 커밋, 브라우저 코드에 키를 넣지 마세요.
2. Settings → Pages에서 GitHub Actions를 배포 방식으로 선택합니다. Actions에서 **Snow forecast**를 선택하고 **Run workflow**를 실행하면 바로 갱신할 수 있습니다. 사이트 파일 변경과 2시간 간격의 예약 실행으로도 갱신됩니다. 예약 실행은 지연되거나 장기 미사용 시 중지될 수 있습니다.
3. Actions는 대표 지점의 공개 수치만 정리해 `site/` 디렉터리를 배포합니다. 방문자의 GPS 좌표나 검색 기록을 수집 작업에 전달하지 않습니다. 활성 자료는 화면 하단과 예측 원리에 표시합니다. 전체 지상 예보 수집에 실패하면 이전 배포를 유지합니다. 유효한 기상청 자료가 없으면 ECMWF 예보를 사용합니다.
4. 응답 형식을 확인할 때는 **Run workflow**에서 형식 검사 항목을 선택합니다. 이 작업은 고정된 위치에서 요청한 자료의 열 이름과 값의 유형만 검사하고 페이지를 변경하지 않습니다.

전국 270개 지점을 네 그룹으로 나눠 2시간마다 수집합니다. 일부 지점만 빠지면 직전 공개본에서 최초 수집 후 4시간 이내인 해당 지점의 자료를 가져옵니다. 모든 시각은 원래의 수집 시각을 유지합니다. [갱신 정보](https://lethe5.github.io/snow-crystal-forecast/latest.json)와 지역별 예보 파일은 GitHub Pages에 공개되며 다음 배포 때 교체됩니다. 배포용 임시 파일의 보관 기간은 하루입니다.

[기상청 API허브](https://apihub.kma.go.kr/)에서 다음 자료를 가공합니다.

- [동네예보 조회](https://apihub.kma.go.kr/apiList.do?seqApi=10) 4.1 실황, 4.2 초단기예보, 4.3 단기예보를 이 순서로 우선 적용합니다. 강수형태와 신적설이 상충하면 신적설 수치는 생략합니다. 4시간보다 오래된 수집 자료, 사용자와 8km 넘게 떨어진 대표 지점은 사용하지 않습니다.
- [KIM 수치예보모델](https://apihub.kma.go.kr/apiList.do?seqApi=9) 1.6.2의 전구 등압면 기온과 물 기준 상대습도를 눈 예보가 있는 지점에 조회합니다. 3시간 간격의 모델 시각과 일치하고 지형 위 유효 층이 2개 이상인 시각만 반영합니다. 다른 시각이나 자료가 부족한 곳에서는 상층에 ECMWF 추정값을 사용합니다.
- [고층관측](https://apihub.kma.go.kr/apiList.do?seqApi=4) 1.1 레윈존데관측은 인근 관측소의 기온과 이슬점 비교에 사용합니다. 관측 위치와 시각이 다를 수 있어 모양 분류에 직접 반영하지 않습니다.

## 호출 횟수와 용량

- 매일 한국 시간 홀수 시각 23분에 수집을 예약합니다. 그룹당 재시도를 포함해 최대 360회 요청합니다. 응답 본문 총량이 75 MB에 도달하기 전에 진행 중인 응답에 필요한 여유를 두고 중단합니다. 정기 실행 12회의 상한은 총 17,280회, 3.6 GB입니다.
- 추가 실행 전에는 한국 시간 기준 당일과 전날 마지막 20분의 수집 이력을 확인합니다. 52그룹을 넘기게 되면 새 작업을 건너뜁니다. 각 작업이 모두 상한까지 썼다고 가정한 예산은 18,720회, 3.9 GB입니다. 작업을 따로 재실행하여 사전 검사를 생략하거나 같은 키를 다른 곳에서 쓴 경우는 별도로 확인해야 합니다.
- GitHub Actions 실행 요약과 갱신 정보의 `usage`에서 해당 회차의 요청 시도 횟수와 수신한 응답 본문 바이트 수를 확인할 수 있습니다. 중단된 연결 등을 기상청이 계산하는 방식과 차이가 날 수 있습니다. 공식 사용량은 [기상청 API허브](https://apihub.kma.go.kr/)에서 확인하세요.

## 개발

의존성 설치 없이 Node.js 22 이상에서 실행할 수 있습니다. `node scripts/test.cjs`와 `scripts/kma-*-test.cjs`의 개별 테스트로 분류와 자료 해석을 검사할 수 있습니다. 브라우저 미리보기는 `site` 폴더를 정적 HTTP 서버로 제공하면 됩니다.
