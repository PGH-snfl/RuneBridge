# RuneBridge · 룬브릿지

두 다리의 수정을 두고 싸우는 150초 카드 전략 게임입니다. 영웅 12명 중 8명을 골라 덱을 짜고, 손패 4장에서 카드와 배치 위치를 정합니다. 영웅은 세 번째 공격마다 고유 궁극기를 사용합니다.

**최신판은 [forge/](forge/)의 Astral AI입니다.** 루트의 `RuneBridge.html`과 `server.js`는 초기 2D판입니다.

[최신 빌드](https://github.com/PGH-snfl/RuneBridge/releases/tag/astral-ai) · [대전 영상](forge/reviews/ai/match.mp4) · [조작법과 전투 규칙](forge/README.md) · [학습 기록](forge/ai/README.md) · [이전 버전](docs/BUILDS.md)

<p align="center">
  <img src="forge/reviews/lobby-mobile.png" alt="Astral 로비" width="30%">
  <img src="forge/reviews/deck-mobile.png" alt="영웅 덱 편집" width="30%">
  <img src="forge/reviews/ai/match.png" alt="학습 AI와의 전투" width="30%">
</p>

## 최신판 실행

Node.js 20 이상과 WebGL 2를 지원하는 브라우저가 필요합니다. 저장소를 내려받거나 릴리스의 `RuneBridge-Trained-AI.zip`을 풀고 아래 명령을 실행하세요. 게임 실행에는 별도 패키지 설치가 필요 없습니다.

```sh
cd forge
node server.cjs
```

[로컬 게임 열기](http://127.0.0.1:8084/) → 설정에서 AI 난이도 선택 → 전투 시작 → 다리 아래 아군 진영에 첫 카드 배치.

- **플레이 모드**는 AI 대전, 자유 연습, 전투 훈련, 같은 PC 두 창의 로컬 1대1입니다. 마지막 AI 대전을 다시 볼 수 있습니다.
- **전장 5개**의 추가 효과와 영웅 상성은 전투 준비에서 켤 수 있습니다. 심연 사원에서 순간이동을 켜면 전용 모델을 씁니다.
- **개발 범위**는 로컬 웹 게임입니다. 인터넷 매칭과 계정 복구는 지원하지 않습니다. 저장된 설정과 AI 리플레이는 해당 브라우저에 남습니다.

## 개발 지도

| 작업 | 시작 파일과 자료 |
|---|---|
| 전투와 밸런스 | [전투 엔진](forge/sim.js) · [영웅 교체 실험](forge/balance.mjs) · [기존 AI 기준 보고서](forge/reviews/balance.md) |
| 화면과 애니메이션 | [전투 화면](forge/main.js) · [전장](forge/world.js) · [영웅](forge/units.js) · [원화](forge/art/) |
| 덱과 대전 | [로비](forge/lobby.js) · [전장 선택](forge/rise.js) · [로컬 서버](forge/server.cjs) |
| AI | [판단 로직](forge/ai/policy.js) · [가중치](forge/ai/model.js) · [재학습 방법](forge/ai/README.md) |
| 검증 | [화면과 영상](forge/reviews/) · [학습 AI 평가](forge/reviews/ai/validation.json) · [전략 편향 분석](docs/RESEARCH.md) |

## 학습 AI와 실험 결과

총 73,456경기로 기본 전략과 순간이동 전용 모델을 학습했습니다. 브라우저에서 현재 전황에 맞춰 배치와 대기를 결정하며, 경기 중 가중치는 고정됩니다. 상대 손패와 에너지는 입력에서 제외합니다.

별도 평가 18,600경기 중 기본 규칙에서 어려움 모델은 기존 어려움 AI를 상대로 4,000전 3,887승을 기록했습니다. 이 수치는 사람 상대 승률을 의미하지 않습니다. [후속 41,600경기](docs/RESEARCH.md)에서 실바 선호와 세린의 낮은 사용률도 확인했습니다.

## 빠른 검증

저장소 전체를 받은 경우 `forge/`에서 실행합니다. 마지막 명령은 이전 버전인 `pixel/`이 필요합니다.

```sh
node simulation.test.mjs
node ai/test.mjs
node compare.mjs
```

브라우저 검사는 [개발 검증 안내](forge/README.md#개발-검증)를 따르세요. [브라우저 대전 기록](forge/reviews/ai/browser.json)에는 실제 AI 명령과 재생 결과가 담겨 있습니다.

## 개발 이력

| 버전 | 위치 | 로컬 포트 |
|---|---|---:|
| Astral AI · 3D 웹 | [forge](forge/README.md) | 8084 |
| 0.11 · Pixel | [pixel](pixel/README.md) | 8083 |
| 0.6 · Reforged | [reforged](reforged/README.md) | 8082 |
| 0.5 · Smooth | [smooth](smooth/README.md) | 8081 |
| 0.3 · 초기 웹 | [루트 프로젝트 안내](README-v0.3.md) | 8080 |

[초기 실험 파일](backup/)과 [모바일 빌드 안내](native/README.md)를 보존했습니다. 이전 문서에 나오는 ZIP과 APK는 [빌드 대조표](docs/BUILDS.md)에서 받으세요. Android 테스트 앱은 이전 2D판입니다.

## 자료 관리

개인 대전 프로필, 계정 키와 서명 키는 커밋하지 않습니다. [Three.js](forge/vendor/LICENSE), [주아](forge/Jua-OFL.txt), [나눔](forge/Nanum-OFL.txt)의 라이선스는 해당 파일을 참고하세요. 제공된 캐릭터와 외부 자료는 재배포 전에 권리 범위를 확인하세요.
