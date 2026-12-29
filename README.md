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
