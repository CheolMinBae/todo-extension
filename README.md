# 📝 TODO 리스트 크롬 익스텐션

React 기반의 날짜별 TODO 관리 크롬 익스텐션입니다. 핀 기능을 통해 브라우저의 모든 탭에서 할일을 확인할 수 있습니다.

## ✨ 주요 기능

- **날짜별 TODO 관리**: 날짜를 선택하여 특정 날짜의 할일을 등록/수정/삭제
- **체크박스 완료 관리**: 체크박스를 통한 직관적인 완료 상태 관리
- **실시간 수정**: 할일 텍스트를 클릭하여 즉시 수정 가능
- **핀 기능**: 우측 상단에 핀을 고정하여 모든 탭에서 할일 확인 가능
- **드래그 이동**: 핀된 창을 마우스로 원하는 위치로 이동
- **히스토리 관리**: 최근 활동 내역을 확인할 수 있는 히스토리 기능
- **컨텍스트 메뉴**: 웹페이지에서 텍스트를 선택하고 우클릭하여 바로 TODO 추가
- **로컬 스토리지**: Chrome Extension Storage API를 사용한 안전한 데이터 저장

## 🚀 설치 및 사용 방법

### 1. 프로젝트 클론 및 의존성 설치

```bash
# 이미 프로젝트가 설정되어 있습니다!
# 패키지 설치 (이미 완료됨)
npm install
```

### 2. 빌드

```bash
# 개발용 빌드 (변경사항 자동 감지)
npm run dev

# 또는 프로덕션 빌드
npm run build
```

빌드가 완료되면 `dist` 폴더가 생성됩니다.

### 3. 크롬 익스텐션 설치

1. **Chrome 브라우저**를 열고 주소창에 `chrome://extensions/` 입력
2. 우측 상단의 **"개발자 모드"** 토글을 활성화
3. **"압축해제된 확장 프로그램을 로드합니다"** 버튼 클릭
4. 프로젝트의 `dist` 폴더를 선택
5. 익스텐션이 설치되면 브라우저 툴바에 📝 아이콘이 나타남

### 4. 사용법

#### 기본 사용법
1. **툴바의 📝 아이콘 클릭** → TODO 리스트 팝업 열기
2. **날짜 선택** → 원하는 날짜의 할일 관리
3. **텍스트 입력 후 "추가" 버튼** → 새 할일 추가
4. **체크박스 클릭** → 완료/미완료 상태 변경
5. **✏️ 버튼** → 할일 수정
6. **🗑️ 버튼** → 할일 삭제

#### 핀 기능 사용법
1. **팝업 헤더의 📍 버튼 클릭** → 핀 모드 활성화
2. **모든 웹페이지에서 우측 상단에 할일 목록 표시**
3. **드래그하여 위치 이동 가능**
4. **✕ 버튼으로 일시적으로 숨기기**
5. **📌 버튼을 다시 클릭하여 핀 모드 해제**

#### 컨텍스트 메뉴 사용법
1. **웹페이지에서 텍스트 선택**
2. **우클릭 → "선택한 텍스트를 TODO로 추가"**
3. **자동으로 오늘 날짜에 할일 추가됨**

## 📁 프로젝트 구조

```
todo-extension/
├── manifest.json          # 크롬 익스텐션 매니페스트
├── package.json           # 패키지 설정
├── webpack.config.js      # 웹팩 설정
├── .babelrc              # Babel 설정
├── src/
│   ├── popup/            # 팝업 UI
│   │   ├── App.jsx       # 메인 React 컴포넌트
│   │   ├── index.js      # 진입점
│   │   ├── popup.html    # HTML 템플릿
│   │   └── popup.css     # 스타일시트
│   ├── components/       # 재사용 컴포넌트
│   │   └── TodoItem.jsx  # 개별 TODO 아이템
│   ├── background/       # 백그라운드 스크립트
│   │   └── background.js # Service Worker
│   ├── content/          # 컨텐츠 스크립트
│   │   ├── content.js    # 핀 기능 구현
│   │   └── content.css   # 핀 스타일
│   ├── utils/            # 유틸리티
│   │   └── storage.js    # 스토리지 관리
│   └── assets/           # 아이콘 및 리소스
└── dist/                 # 빌드 결과물 (생성됨)
```

## 🛠️ 개발 스크립트

```bash
# 개발 모드 (자동 리빌드)
npm run dev

# 프로덕션 빌드
npm run build

# 개발 서버 (테스트용)
npm start
```

## 📝 데이터 저장

- **Chrome Extension Storage API** 사용
- **날짜별 키-값 구조**로 데이터 저장
- **히스토리**: 최대 100개 항목 유지
- **핀 상태**: 브라우저 재시작 시에도 유지

### 저장 구조 예시
```javascript
{
  "todos_2024-01-15": [
    {
      "id": "1705123456789",
      "text": "회의 준비하기",
      "completed": false,
      "createdAt": "2024-01-15T09:30:00.000Z",
      "date": "2024-01-15"
    }
  ],
  "pinStatus": true,
  "history": [
    {
      "action": "added",
      "todo": {...},
      "timestamp": "2024-01-15T09:30:00.000Z"
    }
  ]
}
```

## 🔧 커스터마이징

### 스타일 변경
- `src/popup/popup.css`: 팝업 UI 스타일
- `src/content/content.css`: 핀된 창 스타일

### 기능 확장
- `src/background/background.js`: 백그라운드 기능 추가
- `src/utils/storage.js`: 스토리지 로직 수정

## 🐛 문제 해결

### 일반적인 문제들

1. **익스텐션이 로드되지 않음**
   - `dist` 폴더가 제대로 생성되었는지 확인
   - 개발자 모드가 활성화되어 있는지 확인

2. **핀 기능이 작동하지 않음**
   - 페이지를 새로고침한 후 다시 시도
   - 일부 보안이 강화된 페이지에서는 제한될 수 있음

3. **데이터가 사라짐**
   - Chrome의 확장 프로그램 데이터 초기화 여부 확인
   - `chrome://extensions/` → 해당 익스텐션 → 세부정보 → 사이트 데이터 확인

### 개발자 도구 사용
```javascript
// 콘솔에서 저장된 데이터 확인
chrome.storage.local.get(null, console.log);

// 특정 날짜 데이터 확인
chrome.storage.local.get(['todos_2024-01-15'], console.log);
```

## 📄 라이선스

MIT License

## 🤝 기여하기

1. 이 레포지토리를 포크
2. 기능 브랜치 생성 (`git checkout -b feature/amazing-feature`)
3. 변경사항 커밋 (`git commit -m 'Add amazing feature'`)
4. 브랜치에 푸시 (`git push origin feature/amazing-feature`)
5. Pull Request 생성

---

## 📞 지원

문제가 발생하거나 기능 요청이 있으시면 이슈를 등록해 주세요!