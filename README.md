# Timetable Architect

대학생이 수강신청 전에 여러 시간표 후보를 비교하는 웹앱을 만들어주세요.

핵심 기능:

1. 강의 후보 입력

- 폼으로 하나씩 입력: 강의명, 교수명(선택), 요일(월~금 중 복수 선택 가능), 시작 시간, 종료 시간, 강의실, 색상 태그

- 입력한 강의 후보들은 목록으로 관리 (수정/삭제 가능)

2. 시간표 안(플랜) 만들기

- "새 시간표 만들기" 버튼으로 A안, B안, C안처럼 여러 개의 시간표를 만들 수 있음 (5개까지 만들 수 있게 만들어주세요)

- 각 시간표 안에서는 입력해둔 강의 후보 목록 중 원하는 강의를 체크박스나 클릭으로 골라서 담음

- 같은 시간표 안에 날짜와 시간이 겹치는 수업이 있어서는 안 됨 (경고 표시)

3. 시간표 시각화

- 월~금 x 시간대의 그리드 형태로 시간표를 보여줌

- 담은 강의가 색상 블록으로 표시되고 강의명이 보임

- 시간이 겹치는 강의를 담으면 빨간색 경고 표시와 함께 "시간 충돌" 안내 메시지

4. 여러 시간표 비교

- 만들어둔 ‘A안/B안/C안/D안/E안’을 탭이나 좌우 슬라이드로 전환하며 볼 수 있음

- 가능하면 5개 시간표를 나란히 놓고 비교하는 화면도 있으면 좋음

5. 디자인

-깔끔하고 모던한 느낌

-70%는 흰색, 25%는 검은색, 5%는 파란색(#1447ff)으로 색 배치를 해주세요. 

6. 모바일

-반응형으로 모바일에서도 잘 보이게 해주세요. 

7. 데이터

-데이터는 우선 로컬(브라우저)에 저장되는 걸로 시작해주세요.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://limintimetableselect.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/176fef69-819e-4433-98ab-1c1cce431799).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
