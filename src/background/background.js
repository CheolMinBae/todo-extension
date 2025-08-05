// 백그라운드 스크립트 - Service Worker
// Chrome Extension의 백그라운드에서 실행되는 스크립트

// 익스텐션 설치 시 초기화
chrome.runtime.onInstalled.addListener((details) => {
  console.log('TODO Extension이 설치되었습니다.');
  
  // 컨텍스트 메뉴 생성 (옵션)
  chrome.contextMenus.create({
    id: 'addTodoFromSelection',
    title: '선택한 텍스트를 TODO로 추가',
    contexts: ['selection']
  });
});

// 컨텍스트 메뉴 클릭 처리
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'addTodoFromSelection') {
    // 선택된 텍스트를 TODO로 추가
    const selectedText = info.selectionText;
    if (selectedText) {
      // 현재 날짜를 키로 사용
      const today = new Date().toISOString().split('T')[0];
      
      // 스토리지에 TODO 추가
      chrome.storage.local.get([`todos_${today}`], (result) => {
        const currentTodos = result[`todos_${today}`] || [];
        const newTodo = {
          id: Date.now().toString(),
          text: selectedText.trim(),
          completed: false,
          createdAt: new Date().toISOString(),
          date: today,
          source: 'context_menu'
        };
        
        const updatedTodos = [...currentTodos, newTodo];
        chrome.storage.local.set({ [`todos_${today}`]: updatedTodos });
        
        // 히스토리에 추가
        chrome.storage.local.get(['history'], (historyResult) => {
          const currentHistory = historyResult.history || [];
          const historyItem = {
            action: 'added',
            todo: newTodo,
            timestamp: new Date().toISOString()
          };
          
          const updatedHistory = [...currentHistory, historyItem];
          if (updatedHistory.length > 100) {
            updatedHistory.splice(0, updatedHistory.length - 100);
          }
          
          chrome.storage.local.set({ history: updatedHistory });
        });
        
        // 알림 표시
              chrome.notifications.create({
        type: 'basic',
        title: 'TODO 추가됨',
        message: `"${selectedText.substring(0, 50)}${selectedText.length > 50 ? '...' : ''}"이(가) 오늘 할일에 추가되었습니다.`
      });
      });
    }
  }
});

// 메시지 처리 (popup과 content script 간 통신)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.type) {
    case 'GET_CURRENT_TAB_INFO':
      // 현재 탭 정보 반환
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          sendResponse({
            tabId: tabs[0].id,
            url: tabs[0].url,
            title: tabs[0].title
          });
        }
      });
      return true; // 비동기 응답을 위해 true 반환

    case 'UPDATE_BADGE':
      // 익스텐션 아이콘에 배지 표시 (완료되지 않은 TODO 개수)
      const { count } = request;
      chrome.action.setBadgeText({
        text: count > 0 ? count.toString() : ''
      });
      chrome.action.setBadgeBackgroundColor({ color: '#667eea' });
      break;

    case 'SHOW_NOTIFICATION':
      // 알림 표시
      const { title, message } = request;
      chrome.notifications.create({
        type: 'basic',
        title: title || 'TODO Extension',
        message: message || '작업이 완료되었습니다.'
      });
      break;

    default:
      break;
  }
});

// 탭 업데이트 시 핀된 TODO가 있다면 content script에 알림
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    // 핀 상태 확인
    chrome.storage.local.get(['pinStatus'], (result) => {
      if (result.pinStatus) {
        // 오늘 날짜의 TODO 가져오기
        const today = new Date().toISOString().split('T')[0];
        chrome.storage.local.get([`todos_${today}`], (todoResult) => {
          const todos = todoResult[`todos_${today}`] || [];
          if (todos.length > 0) {
            // content script에 핀된 TODO 표시 요청
            chrome.tabs.sendMessage(tabId, {
              type: 'SHOW_PINNED_TODOS',
              todos: todos
            }).catch(() => {
              // content script가 아직 로드되지 않았을 수 있으므로 오류 무시
            });
          }
        });
      }
    });
  }
});

// 알람 설정 (선택적 기능)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailyReminder') {
    // 매일 리마인더 알림
    chrome.notifications.create({
      type: 'basic',
      title: '📝 TODO 리마인더',
      message: '오늘 할일을 확인해보세요!'
    });
  }
});

// 일일 리마인더 설정 (선택적)
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create('dailyReminder', {
    delayInMinutes: 1,
    periodInMinutes: 24 * 60 // 24시간마다
  });
});

console.log('TODO Extension 백그라운드 스크립트가 시작되었습니다.');