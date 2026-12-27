# 장젠 시로(张謇诗路) · 난퉁 만유

> 🌐 **언어 / Languages**: [简体中文](../../README.md) | [English](./README.en.md) | [日本語](./README.ja.md) | **한국어**

[웹사이트 열기](https://loveeti.top/) · [칠경 시가 지도](https://loveeti.top/v3/exhibit.html#map) · [시가 오디오·영상](https://loveeti.top/v3/poetry.html) · [유지보수 가이드](../../v3/README.md)

**《장젠 시로(张謇诗路)》**는 청말 장원 급제자이자 근대 실업가인 장젠(张謇)의 시문, 난퉁(南通) 향토 문헌, 그리고 오늘날의 명소를 하나의 인터랙티브 지도 위에 담아낸 디지털 인문학 웹 프로젝트입니다. 한 편의 시에서 관련 장소를 찾아가거나, 현재의 명소에서 대응하는 문헌 서목과 정확한 페이지 번호를 역으로 조회할 수 있습니다. 사이트 내의 **「강해열조생(江海阅潮生)」**은 2026년 난퉁시 공공도서관 향토문헌전의 온라인 전시 가이드입니다.

---

## 어디서 시작할까요

| 진입 메뉴 | 주요 기능 |
| --- | --- |
| [난퉁 칠경 홈](https://loveeti.top/) | 수묵 인트로 연출을 거쳐 지역이나 테마별로 정거장을 선택하고, 첫 화면에서 칠경 시가 지도를 바로 열 수 있습니다. |
| [칠경 시가 지도](https://loveeti.top/v3/exhibit.html#map) | 거리 지도와 구역 모식도를 전환하며 56곳의 명소, 무형문화유산, 향토 미식, 교통 정보를 탐색합니다. 장소 상세 카드에 시문·서목·쪽수가 연결되어 있으며 길찾기와 공유를 지원합니다. |
| [강해 서가(江海书架)](https://loveeti.top/v3/exhibit.html#books) | 도서명, 지명, 지역별로 전시 문헌을 검색하고 책에서 관련 장소로 바로 이동할 수 있습니다. |
| [시가 오디오·영상](https://loveeti.top/v3/poetry.html) | 원시를 읽고 낭독 음성을 들으며, 대응하는 시화(诗画) 영상, 독서 노트, 관계도를 감상합니다. |
| [모션 인터랙티브판 《장원공 장젠과 함께 떠나는 난퉁 여행》](https://loveeti.top/v3/jianghai/index.html) | 한 올의 무명실로 엮어낸 31페이지 WebGL 인터랙티브 전시입니다. 페이지 넘김, 챕터 이동, 장소 클릭 시 지도 직행을 지원합니다. |
| [홍보 영상 《일선강해(一线江海)》](https://loveeti.top/v3/film.html) | 무형유산·문화관광·인문·풍미·신도시의 5개 장으로 난퉁을 조망하며 소재 출처와 라이선스가 함께 수록되어 있습니다. |
| [발표용 슬라이드 《시구를 땅 위에 내리다》](https://loveeti.top/talk/) | 외부 발표용 15페이지 웹 슬라이드(약 8~10분 분량)입니다. 방향키로 넘기고 `P`로 발표자 대본, `F`로 전체화면, `C`로 소재 출처, `H`로 전체 단축키를 확인합니다. |
| [8수 시가 아카이브](https://loveeti.top/v3/shilu.html#archive) · [클래식 시가 지도](https://loveeti.top/v3/research.html) | 시 제목이나 장소별로 깊이 읽고 관계도 단서를 클릭해 원시와 대조해 볼 수 있습니다. |
| [나의 시로 여권(诗路护照)](https://loveeti.top/v3/#passport) | 난퉁 칠경(하이먼·퉁저우·루가오·루둥·하이안·치둥·충촨) 방문 도장과 관찰 카드를 기록합니다. 7개 지역의 스탬프를 모두 모으면 「나의 디지털 강해 인상」을 생성할 수 있습니다. |
| [3D 가이드 샤오퉁(小通)](https://loveeti.top/v3/#top) | 우측 하단의 3D 캐릭터 샤오퉁을 클릭하면 대화창 위에 엎드린 채로 이야기를 나누며, 지도 장소 카드에서 「샤오퉁에게 묻기」를 눌러 해당 명소 정보를 바로 확인할 수도 있습니다. |

> **로컬 기록 안내**: 샤오퉁은 사이트 내 문헌 자료와 로컬 규칙을 바탕으로 답변합니다. 여권 스탬프, 관찰 카드, 여행자 프로필은 현재 브라우저의 IndexedDB(`zhangjian-poetry-observations-v2`)에 저장됩니다. 도메인이나 로컬 포트를 변경하면 기록이 분리되므로 기존 기록을 보려면 원래 접속했던 주소를 사용해 주세요.

---

## 디렉터리 구조 및 아키텍처

본 사이트는 순수 HTML, CSS, JavaScript(Three.js, Leaflet, ECharts 활용)로 동작하며 별도의 백엔드 서버 없이 정적 파일 서버만으로 바로 배포·실행할 수 있습니다.

```text
.
├── index.html                  # 공개 루트 진입점 (쿼리·해시를 유지한 채 ./v3/ 로 연결, 비-JS 환경 폴백 겸용)
├── v3/                         # 현재 운영 중인 메인 사이트 디렉터리 (loveeti.top)
│   ├── index.html              # 메인 홈 (수묵 인트로, 칠경 지도, 추천 코스, 시로 여권)
│   ├── exhibit.html            # 향토문헌전 듀얼 지도, 장소 상세 카드, 강해 서가, 무형유산·미식 안내
│   ├── poetry.html             # 시가 오디오·영상, 독서 노트, 연보 영상
│   ├── shilu.html              # 8수 시가 아카이브 및 시경 주석
│   ├── research.html           # 클래식 시가 지도 및 인물·주제 관계도
│   ├── film.html               # 홍보 영상 《일선강해》
│   ├── handoff.html            # 도서관 검수 항목 및 자료 인계 페이지
│   ├── jianghai/               # 31페이지 3D 모션 전시 및 WebGL 셰이더 소스 (jianghai/src/)
│   ├── js/                     # 모듈형 프론트엔드 로직, 문헌 데이터셋, 거리 지도 및 3D 샤오퉁 스크립트
│   └── README.md               # v3 페이지별 파일 매핑, 딥링크 규칙 및 유지보수 가이드
├── assets/                     # 공용 자산 (시 낭독 MP3, 시화 MP4, 포스터, 풍경 사진, Leaflet/ECharts)
├── classic/                    # 초기 클래식 단일 페이지 버전 보존본
├── film/                       # 홍보 영상 고정 리다이렉트 진입점
├── talk/                       # 15페이지 인터랙티브 발표 슬라이드 《시구를 땅 위에 내리다》
└── .github/workflows/deploy.yml # GitHub Pages 자동 배포 워크플로
```

---

## 로컬 미리보기 및 점검

GitHub에서 전체 저장소를 클론하거나 다운로드한 뒤, 저장소 루트 디렉터리에서 정적 웹 서버를 실행합니다.

```sh
python3 -m http.server 8879 --bind 127.0.0.1
```

브라우저에서 [로컬 홈 (http://127.0.0.1:8879/v3/)](http://127.0.0.1:8879/v3/)을 엽니다. `v3/` 내부 페이지는 상위 루트 디렉터리의 이미지, 오디오·비디오 및 스크립트를 참조하므로 미리보기 시 전체 디렉터리 구조를 그대로 유지해 주세요.

### 자동화 QA 점검 (선택 사항)

Playwright와 Chromium이 설치된 환경에서는 저장소 루트에서 기존 점검 스크립트를 실행할 수 있습니다.

```sh
QA_URL=http://127.0.0.1:8879 node v3/qa/check-home.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-dual-map.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-culture.cjs
QA_URL=http://127.0.0.1:8879 node v3/qa/check-study-desk.cjs
```

### 서브 프로젝트 다시 빌드하기 (선택 사항)

- **발표용 슬라이드 (`talk/`)**: `talk/src/story.js`에서 문구와 대본·타이밍을 수정한 뒤 `talk/` 폴더에서 `npm install && npm run build`를 실행합니다(자세한 내용은 [talk/README.md](../../talk/README.md) 참고).
- **31페이지 모션 전시 (`v3/jianghai/`)**: 3D 장면과 셰이더 번들링 방법은 [v3/jianghai/src/README.md](../../v3/jianghai/src/README.md)를 참고하세요.

---

## 배포 및 버전 기록

`main` 브랜치는 [GitHub Pages 워크플로](../../.github/workflows/deploy.yml)를 통해 [loveeti.top](https://loveeti.top/)에 자동 배포됩니다.

| 웹사이트 버전 | 기록 및 태그 |
| --- | --- |
| 2026-12-25 · 전체 사이트 개편 및 신규 3D 샤오퉁 | [버전 설명](../../v3/RELEASE-2026-12-25-REDESIGN.md) |
| 2026-12-24 · 모션 인터랙티브 전시 및 홍보 영상 | [버전 설명](../../v3/RELEASE-2026-12-24-JIANGHAI.md) |
| 2026-11-24 · 샤오퉁 가이드 도입 | [버전 설명](../../v3/RELEASE-2026-11-24-XIAOTONG.md) · [릴리스 태그](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-xiaotong) |
| 2026-11-24 · 홈 내비게이션 개편 | [버전 설명](../../v3/RELEASE-2026-11-24.md) · [이전 롤백 지점](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tree/production-2026-11-24-navigation) |
| 2026-11-22 · 장소 영상 및 시가 오디오·영상 | [버전 설명](../../v3/RELEASE-2026-11-22.md) |
| 이전 버전 | [릴리스 태그 목록](https://github.com/zhenghuiyu06/zhangjian-poetry-map/tags) |

롤백하기 전에는 대상 버전과 그 이후의 커밋 내역을 먼저 확인해 주세요. GitHub의 버전 이력을 보존하기 위해 새로운 `git revert` 커밋을 생성하여 배포합니다. 파일 위치, 점검 절차 및 롤백 예시는 [유지보수 가이드](../../v3/README.md)에서 확인할 수 있습니다.

---

## 자료 및 소재 출처

각 장소에 대응하는 서목, 쪽수, 시문은 장소 상세 카드에서 확인할 수 있으며, 사진 출처와 라이선스는 관련 페이지에 표기되어 있습니다. 도서관 측 대조·검수 항목은 [자료 인계 페이지](../../v3/handoff.html)를 참고하세요.

- **호하 야경(濠河夜景)**, 大眼夹 촬영, CC BY-SA 3.0. [원본 이미지](https://commons.wikimedia.org/wiki/File:Hao_River_in_The_Evening.JPG)
- **난다제 거리 풍경(南大街街景)**, 4084470 0.smil 촬영, CC BY 4.0. [원본 이미지](https://commons.wikimedia.org/wiki/File:Nantong_Bus_Route_G1_at_Nan_Dajie_in_Jiangsu,_China_20260219.jpg)
- **루둥 샤오양커우 갯벌(如东小洋口滩涂)**, Alastair Rae 촬영, CC BY-SA 2.0. [원본 이미지](https://commons.wikimedia.org/wiki/File:Xiaoyangkou_(15248630404).jpg)
