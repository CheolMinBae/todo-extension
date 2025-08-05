// Content Script - 웹 페이지에 주입되는 스크립트
// 핀 기능을 위해 페이지에 TODO 리스트를 오버레이로 표시

// CSS 스타일을 동적으로 주입
const injectCSS = () => {
  const style = document.createElement('style');
  style.textContent = `
    #todo-extension-pinned-container * {
      box-sizing: border-box;
    }

    #todo-pinned-content::-webkit-scrollbar {
      width: 6px;
    }

    #todo-pinned-content::-webkit-scrollbar-track {
      background: #f1f1f1;
      border-radius: 3px;
    }

    #todo-pinned-content::-webkit-scrollbar-thumb {
      background: #c1c1c1;
      border-radius: 3px;
    }

    #todo-pinned-content::-webkit-scrollbar-thumb:hover {
      background: #a8a8a8;
    }

    @keyframes slideInFromRight {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    #todo-extension-pinned-container {
      animation: slideInFromRight 0.3s ease-out;
    }

    #todo-extension-pinned-container .todo-item:hover {
      transform: translateX(-2px);
      transition: transform 0.2s ease;
    }

    #todo-extension-pinned-container input[type="checkbox"]:focus {
      outline: 2px solid #667eea;
      outline-offset: 2px;
    }

    @media (max-width: 768px) {
      #todo-extension-pinned-container {
        width: 280px !important;
        max-height: 350px !important;
      }
    }

    @media (max-width: 480px) {
      #todo-extension-pinned-container {
        width: calc(100vw - 40px) !important;
        max-width: 280px !important;
        left: 20px !important;
        right: 20px !important;
      }
    }
  `;
  document.head.appendChild(style);
};

// 페이지 로드시 CSS 주입
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectCSS);
} else {
  injectCSS();
}

let pinnedTodoContainer = null;
let isDragging = false;
let dragOffset = { x: 0, y: 0 };

// 핀된 TODO 컨테이너 생성
function createPinnedTodoContainer() {
  if (pinnedTodoContainer) {
    return pinnedTodoContainer;
  }

  const container = document.createElement('div');
  container.id = 'todo-extension-pinned-container';
  container.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 300px;
    max-height: 400px;
    background: white;
    border: 2px solid #667eea;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
    font-size: 14px;
    overflow: hidden;
    display: none;
    user-select: none;
  `;

  // 헤더 생성
  const header = document.createElement('div');
  header.style.cssText = `
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 12px 16px;
    cursor: move;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
  `;
  
  const title = document.createElement('span');
  title.textContent = '📝 오늘의 할일';
  header.appendChild(title);

  const closeButton = document.createElement('button');
  closeButton.textContent = '✕';
  closeButton.style.cssText = `
    background: none;
    border: none;
    color: white;
    font-size: 16px;
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    transition: background-color 0.2s;
  `;
  closeButton.addEventListener('click', hidePinnedTodos);
  closeButton.addEventListener('mouseenter', () => {
    closeButton.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
  });
  closeButton.addEventListener('mouseleave', () => {
    closeButton.style.backgroundColor = 'transparent';
  });
  header.appendChild(closeButton);

  // 드래그 기능 추가
  header.addEventListener('mousedown', startDrag);

  // 콘텐츠 영역 생성
  const content = document.createElement('div');
  content.id = 'todo-pinned-content';
  content.style.cssText = `
    max-height: 300px;
    overflow-y: auto;
    padding: 16px;
  `;

  container.appendChild(header);
  container.appendChild(content);
  document.body.appendChild(container);

  pinnedTodoContainer = container;
  return container;
}

// 드래그 시작
function startDrag(e) {
  if (!pinnedTodoContainer) return;
  
  isDragging = true;
  const rect = pinnedTodoContainer.getBoundingClientRect();
  dragOffset.x = e.clientX - rect.left;
  dragOffset.y = e.clientY - rect.top;
  
  document.addEventListener('mousemove', drag);
  document.addEventListener('mouseup', stopDrag);
  e.preventDefault();
}

// 드래그 중
function drag(e) {
  if (!isDragging || !pinnedTodoContainer) return;
  
  const newX = e.clientX - dragOffset.x;
  const newY = e.clientY - dragOffset.y;
  
  // 화면 경계 체크
  const maxX = window.innerWidth - pinnedTodoContainer.offsetWidth;
  const maxY = window.innerHeight - pinnedTodoContainer.offsetHeight;
  
  const constrainedX = Math.max(0, Math.min(newX, maxX));
  const constrainedY = Math.max(0, Math.min(newY, maxY));
  
  pinnedTodoContainer.style.left = constrainedX + 'px';
  pinnedTodoContainer.style.top = constrainedY + 'px';
  pinnedTodoContainer.style.right = 'auto';
  pinnedTodoContainer.style.bottom = 'auto';
}

// 드래그 종료
function stopDrag() {
  isDragging = false;
  document.removeEventListener('mousemove', drag);
  document.removeEventListener('mouseup', stopDrag);
}

// 핀된 TODO 표시
function showPinnedTodos(todos) {
  const container = createPinnedTodoContainer();
  const content = container.querySelector('#todo-pinned-content');
  
  if (!todos || todos.length === 0) {
    content.innerHTML = `
      <div style="text-align: center; color: #6c757d; padding: 20px;">
        오늘 등록된 할일이 없습니다.
      </div>
    `;
  } else {
    content.innerHTML = todos.map(todo => `
      <div style="
        display: flex; 
        align-items: center; 
        gap: 8px; 
        padding: 8px; 
        border-radius: 4px; 
        margin-bottom: 6px;
        background: ${todo.completed ? '#d4edda' : '#f8f9fa'};
        opacity: ${todo.completed ? '0.7' : '1'};
      ">
        <input 
          type="checkbox" 
          ${todo.completed ? 'checked' : ''} 
          onchange="togglePinnedTodo('${todo.id}')"
          style="cursor: pointer;"
        />
        <span style="
          flex: 1; 
          font-size: 13px; 
          line-height: 1.3;
          text-decoration: ${todo.completed ? 'line-through' : 'none'};
          color: ${todo.completed ? '#6c757d' : '#212529'};
        ">
          ${escapeHtml(todo.text)}
        </span>
      </div>
    `).join('');
  }
  
  container.style.display = 'block';
}

// 핀된 TODO 숨기기
function hidePinnedTodos() {
  if (pinnedTodoContainer) {
    pinnedTodoContainer.style.display = 'none';
  }
  
  // 백그라운드에 핀 상태 해제 알림
  chrome.runtime.sendMessage({ type: 'PIN_STATUS_CHANGED', pinned: false });
}

// 핀된 TODO 체크박스 토글
function togglePinnedTodo(todoId) {
  // popup에 메시지 전송하여 TODO 상태 변경 요청
  chrome.runtime.sendMessage({
    type: 'TOGGLE_TODO_FROM_PIN',
    todoId: todoId
  });
}

// HTML 이스케이프 함수
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

// 백그라운드 스크립트로부터 메시지 수신
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.type) {
    case 'SHOW_PINNED_TODOS':
      showPinnedTodos(request.todos);
      break;
      
    case 'HIDE_PINNED_TODOS':
      hidePinnedTodos();
      break;
      
    case 'UPDATE_PINNED_TODOS':
      if (pinnedTodoContainer && pinnedTodoContainer.style.display === 'block') {
        showPinnedTodos(request.todos);
      }
      break;
      
    default:
      break;
  }
  
  sendResponse({ success: true });
});

// 전역 함수로 등록 (인라인 이벤트 핸들러에서 사용)
window.togglePinnedTodo = togglePinnedTodo;

// 페이지 로드 시 핀 상태 확인
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['pinStatus'], (result) => {
    if (result.pinStatus) {
      // 오늘 날짜의 TODO 가져오기
      const today = new Date().toISOString().split('T')[0];
      chrome.storage.local.get([`todos_${today}`], (todoResult) => {
        const todos = todoResult[`todos_${today}`] || [];
        showPinnedTodos(todos);
      });
    }
  });
});

// 윈도우 리사이즈 시 핀된 컨테이너 위치 조정
window.addEventListener('resize', () => {
  if (pinnedTodoContainer && pinnedTodoContainer.style.display === 'block') {
    const rect = pinnedTodoContainer.getBoundingClientRect();
    const maxX = window.innerWidth - pinnedTodoContainer.offsetWidth;
    const maxY = window.innerHeight - pinnedTodoContainer.offsetHeight;
    
    if (rect.right > window.innerWidth) {
      pinnedTodoContainer.style.left = maxX + 'px';
      pinnedTodoContainer.style.right = 'auto';
    }
    
    if (rect.bottom > window.innerHeight) {
      pinnedTodoContainer.style.top = maxY + 'px';
      pinnedTodoContainer.style.bottom = 'auto';
    }
  }
});

console.log('TODO Extension content script가 로드되었습니다.');