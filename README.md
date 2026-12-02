# CL's AI Office ☁️🚀

버즈 · 우디 · 제시 3인 연합 · 대장님 지휘 데스크 — CL 님의 업무·일정·한도 상태를 한 화면에서 보는 대회의실입니다.

- 주소: https://cl-ai-office.github.io/
- 성격: **공개 페이지**입니다. 주소·연락처·계좌/카드 번호·주민번호·상세 진료 내용은 올리지 않습니다. 업무·일정·재고·한도 요약만 담습니다.

## 구조

```
index.html          화면 뼈대 (거의 고정)
style.css           토이스토리 앤디의 방 테마
app.js              data/status.json을 읽어 화면 전체를 그림
data/status.json    ← 평소에 고치는 곳은 여기 하나
assets/             room-3d.jpg (무대 배경, 3D 영화 고증 앤디의 방), buzz.png, woody.png, jessie.png, woody-head.png, buzz-head.png (헤더 아바타)
```

## 현황 갱신하는 법

1. `data/status.json`을 연다.
2. 아래 항목을 고친다.
   - `meta.subtitle` — 헤더 제목 아래 한 줄 부제. **화면에는 이 한 줄만 나옵니다**(`app.js`가 `subtitle`만 그리고, 비어 있을 때만 `ownerLine`으로 대체). 문구를 늘리려면 여기 한 곳만 고치면 되고, `ownerLine`을 함께 적으면 중복으로 보이므로 쓰지 않습니다.
   - `meta.lastUpdated`, `meta.lastUpdatedAt`, `meta.nextUpdate` — 갱신 시각·다음 확인
   - `members[].bubble` — 무대 말풍선 한 줄 상태
   - `members[].handle` / `members[].device` — 역할 표기만 씁니다(`Main · 본폰`, `Sub 1 · 세컨폰`, `Sub 2 · 서드폰`). 실명·계정 핸들은 적지 않습니다.
   - `members[].limit` — 일일 한도 상태 (`state`, `basis`, `asOf`, `tone`) · `tone`은 `good` / `warn` / `bad`
     추정 퍼센트는 쓰지 않습니다. 앱 밖에서 정확한 잔여량을 조회할 수 없기 때문에, 실제로 확인된 상태(소진·리셋 티켓 충전 시각 등)만 적고 `asOf`에 기준 시각을 남깁니다. 예: `{"state":"정상 가동","basis":"18:10 한도 소진 → 19:23 리셋 티켓 충전으로 복구","asOf":"19:23 (KST)","tone":"good"}`
   - `members[].tasks` — 지휘실·체크리스트에 그대로 나옴 (`state`: `done` / `wait` / `next`)
   - `projects[]` — 주요 안건 카드 (`progress` 0~100, `steps[].state`)
   - `feed[]` — 오늘의 보고 타임라인 (최신이 위)
   - `schedule[]` — 자동 스케줄 (`kind`: `정기` / `오늘` / `기한`)
3. 저장 → `git add -A && git commit -m "현황 갱신" && git push` → 1~2분 뒤 사이트에 반영.

JSON은 쉼표와 따옴표만 정확하면 되고, 저장 후 새로고침 버튼(🔄)으로 최신 파일을 다시 읽습니다.

## 확인한 외부 이미지 출처 (비상업 개인용)

- 무대 배경: Toy Story — Andy's Room (virtualbackgrounds.site 배포본, © Disney/Pixar)
- 버즈: PNG All `Buzz-Lightyear-PNG-Images.png`
- 우디: PNG All `Toy-Story-Movie-PNG-Clipart.png` (1600×2716 → 691×1400로 축소)
- 제시: PNG All `Toy-Story-Barbie-Fashion-Outfit-PNG.png` (1000×1645 → 715×1400로 축소)

개인 감상용 페이지이며 상업적 이용은 하지 않습니다.
