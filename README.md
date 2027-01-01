# IIDX Diff Snap

**[최신 APK 다운로드](https://github.com/dmfox13921/iidx-diff-snap/releases/latest)**

<img src="IIDX-Diff-Snap-guide.png" alt="IIDX Diff Snap 사용 안내: 사용 방법, 체감 난이도 출처, 인식 유의사항, 오프라인 작동과 개인정보 보호, 지원 환경" width="760">

<details>
<summary>안내 문구 (텍스트)</summary>

## beatmania IIDX 유저난이도 확인 어플

IIDX Diff Snap은 아케이드 및 INFINITAS의 선곡 화면을 촬영하여 악곡별 체감 난이도를 표시하는 안드로이드 앱입니다. 내장 OCR과 난이도 데이터베이스를 사용해 제한된 선곡 시간 안에 여러 악곡의 난이도를 동시에 확인할 수 있도록 설계되었습니다.

### 사용 방법

1. 게임 환경(AC / INFINITAS), 플레이 스타일(SP / DP), 게이지 옵션을 선택합니다.
2. 카메라를 실행하고 게임의 선곡 화면을 촬영합니다.
3. 앱이 악곡명과 공식 난이도를 분석하여 기존 난이도 숫자 왼쪽에 체감 난이도를 표시합니다.

NORMAL, HYPER, ANOTHER, LEGGENDARIA 채보는 공식 난이도 숫자의 색상을 기반으로 자동 구분합니다. 분석 대상은 공식 난이도 ☆8~12입니다.

### 체감 난이도 및 데이터 출처

**SP | CPI:Next**

- EASY, NORMAL, HARD 게이지별 체감 난이도 제공

**DP | SNJ@KMZS**

- 비공식 난이도표를 기반으로 체감 난이도 표시
- INFINITAS의 경우 AC 데이터를 참고값으로 제공

**DP ☆12 | ereter.net**

- EASY, HARD, EX HARD 게이지별 발광 BMS 환산 난이도를 ★0.0 형식으로 추가 표시
- NORMAL 게이지는 SNJ@KMZS 난이도만 표시

### 인식 정확도 및 이용 시 유의사항

- 특수문자, 복잡한 한자, 긴 악곡명은 촬영 상태에 따라 인식이 어려울 수 있습니다.
- 선택 중인 악곡은 표시 위치가 달라 인식되지 않을 수 있습니다. 이 경우 선곡 위치를 한 칸 이동하여 다시 촬영해 주세요.
- ~가 붙은 난이도는 유사도 기반으로 추정한 결과이므로 실제 악곡과 일치하지 않을 수 있습니다.
- 화면을 가능한 한 정면에서 촬영하고 악곡 목록 전체가 사진에 포함되도록 해 주세요.
- OCR log 버튼에서 인식 결과를 확인하고 복사할 수 있습니다.

### 오프라인 작동 및 개인정보 보호

OCR 엔진과 난이도 데이터베이스는 앱에 내장되어 있어 별도의 인터넷 연결이나 계정 로그인이 필요하지 않습니다. GPT를 비롯한 외부 웹 AI API를 사용하지 않으며, 촬영 이미지 및 분석 결과를 자동으로 저장하거나 외부 서버로 전송하지 않습니다.

난이도 데이터는 실시간 조회 방식이 아닌 내장형 데이터베이스로 제공되며, 앱 하단에서 버전과 DB 업데이트 날짜를 확인할 수 있습니다.

### 지원 환경

Android 8 이상 · ARM64 · v1.6.0 · 18.79 MB  
DB 업데이트: 2027.01.01 (KST)

※ IIDX Diff Snap은 비공식 팬 제작 도구이며 KONAMI 및 데이터 제공 사이트의 공식 앱이 아닙니다. 표시되는 난이도는 참고용이며, 관련 상표 및 원자료의 권리는 각 권리자에게 있습니다.

</details>

**자료 출처:** [CPI:Next](https://cpi-next.com/pred.html?tab=detail) · [SNJ@KMZS](https://zasa.sakura.ne.jp/dp/) · [ereter.net](https://ereter.net/iidxsongs/analytics/perlevel/)
