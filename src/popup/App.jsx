import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import TodoItem from '../components/TodoItem';
import { StorageManager } from '../utils/storage';

// 안전한 메시지 전송 헬퍼 함수
const safeSendMessage = (tabId, message, callback = null) => {
  safeSendMessage(tabId, message, (response) => {
    if (chrome.runtime.lastError) {
      // content script가 없거나 준비되지 않은 경우 - 조용히 무시
      console.log('Content script not ready for tab:', tabId, chrome.runtime.lastError.message);
    } else if (callback) {
      callback(response);
    }
  });
};

const App = () => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [todoText, setTodoText] = useState('');
  const [todos, setTodos] = useState([]);
  const [history, setHistory] = useState([]);
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    // 선택된 날짜의 할일 목록 로드
    loadTodos();
    // 핀 상태 로드
    loadPinStatus();
    // 히스토리 로드
    loadHistory();
  }, [selectedDate]);

  const loadTodos = async () => {
    try {
      const todosData = await StorageManager.getTodosByDate(selectedDate);
      setTodos(todosData || []);
    } catch (error) {
      console.error('할일 로드 실패:', error);
    }
  };

  const loadPinStatus = async () => {
    try {
      const pinStatus = await StorageManager.getPinStatus();
      setIsPinned(pinStatus);
    } catch (error) {
      console.error('핀 상태 로드 실패:', error);
    }
  };

  const loadHistory = async () => {
    try {
      const historyData = await StorageManager.getHistory();
      setHistory(historyData.slice(-10)); // 최근 10개만 표시
    } catch (error) {
      console.error('히스토리 로드 실패:', error);
    }
  };

  const addTodo = async () => {
    if (!todoText.trim()) return;

    const newTodo = {
      id: Date.now().toString(),
      text: todoText.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
      date: selectedDate
    };

    try {
      await StorageManager.addTodo(selectedDate, newTodo);
      await StorageManager.addToHistory({
        action: 'added',
        todo: newTodo,
        timestamp: new Date().toISOString()
      });

      setTodos(prev => [...prev, newTodo]);
      setTodoText('');
      loadHistory(); // 히스토리 새로고침

      // 핀이 활성화되어 있다면 컨텐츠 스크립트에 업데이트 알림
      if (isPinned) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            safeSendMessage(tabs[0].id, { 
              type: 'UPDATE_PINNED_TODOS', 
              todos: [...todos, newTodo] 
            });
          }
        });
      }
    } catch (error) {
      console.error('할일 추가 실패:', error);
    }
  };

  const toggleTodo = async (todoId) => {
    const updatedTodos = todos.map(todo => {
      if (todo.id === todoId) {
        const updatedTodo = { ...todo, completed: !todo.completed };
        
        // 히스토리에 추가
        StorageManager.addToHistory({
          action: updatedTodo.completed ? 'completed' : 'uncompleted',
          todo: updatedTodo,
          timestamp: new Date().toISOString()
        });

        return updatedTodo;
      }
      return todo;
    });

    try {
      await StorageManager.updateTodos(selectedDate, updatedTodos);
      setTodos(updatedTodos);
      loadHistory();

      // 핀된 TODO 업데이트
      if (isPinned) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            safeSendMessage(tabs[0].id, { 
              type: 'UPDATE_PINNED_TODOS', 
              todos: updatedTodos 
            });
          }
        });
      }
    } catch (error) {
      console.error('할일 상태 변경 실패:', error);
    }
  };

  const editTodo = async (todoId, newText) => {
    const updatedTodos = todos.map(todo => {
      if (todo.id === todoId) {
        const updatedTodo = { ...todo, text: newText };
        
        // 히스토리에 추가
        StorageManager.addToHistory({
          action: 'edited',
          todo: updatedTodo,
          oldText: todo.text,
          timestamp: new Date().toISOString()
        });

        return updatedTodo;
      }
      return todo;
    });

    try {
      await StorageManager.updateTodos(selectedDate, updatedTodos);
      setTodos(updatedTodos);
      loadHistory();

      // 핀된 TODO 업데이트
      if (isPinned) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            safeSendMessage(tabs[0].id, { 
              type: 'UPDATE_PINNED_TODOS', 
              todos: updatedTodos 
            });
          }
        });
      }
    } catch (error) {
      console.error('할일 수정 실패:', error);
    }
  };

  const deleteTodo = async (todoId) => {
    const todoToDelete = todos.find(todo => todo.id === todoId);
    const updatedTodos = todos.filter(todo => todo.id !== todoId);

    try {
      await StorageManager.updateTodos(selectedDate, updatedTodos);
      await StorageManager.addToHistory({
        action: 'deleted',
        todo: todoToDelete,
        timestamp: new Date().toISOString()
      });

      setTodos(updatedTodos);
      loadHistory();

      // 핀된 TODO 업데이트
      if (isPinned) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]) {
            safeSendMessage(tabs[0].id, { 
              type: 'UPDATE_PINNED_TODOS', 
              todos: updatedTodos 
            });
          }
        });
      }
    } catch (error) {
      console.error('할일 삭제 실패:', error);
    }
  };

  const togglePin = async () => {
    const newPinStatus = !isPinned;
    
    try {
      await StorageManager.setPinStatus(newPinStatus);
      setIsPinned(newPinStatus);

      // 모든 탭에 핀 상태 변경 알림
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
          if (tab.id) {
            safeSendMessage(tab.id, { 
              type: newPinStatus ? 'SHOW_PINNED_TODOS' : 'HIDE_PINNED_TODOS',
              todos: newPinStatus ? todos : []
            });
          }
        });
      });
    } catch (error) {
      console.error('핀 상태 변경 실패:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      addTodo();
    }
  };

  const formatHistoryDate = (timestamp) => {
    try {
      return format(parseISO(timestamp), 'MM/dd HH:mm', { locale: ko });
    } catch {
      return '';
    }
  };

  const getHistoryText = (item) => {
    const actions = {
      added: '추가됨',
      completed: '완료됨',
      uncompleted: '미완료로 변경됨',
      edited: '수정됨',
      deleted: '삭제됨'
    };
    
    const actionText = actions[item.action] || item.action;
    const todoText = item.todo?.text || '';
    const timeText = formatHistoryDate(item.timestamp);
    
    return `[${timeText}] ${todoText} - ${actionText}`;
  };

  return (
    <div className="app">
      <header className="header">
        <h1>📝 TODO 리스트</h1>
        <button 
          className={`pin-button ${isPinned ? 'pinned' : ''}`}
          onClick={togglePin}
          title={isPinned ? '핀 해제' : '핀 고정'}
        >
          {isPinned ? '📌' : '📍'}
        </button>
      </header>

      <div className="date-selector">
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="date-input"
        />
      </div>

      <div className="todo-input">
        <div className="input-group">
          <input
            type="text"
            value={todoText}
            onChange={(e) => setTodoText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="새 할일을 입력하세요..."
            className="todo-text-input"
          />
          <button 
            onClick={addTodo}
            disabled={!todoText.trim()}
            className="add-button"
          >
            추가
          </button>
        </div>
      </div>

      <div className="todo-list">
        {todos.length === 0 ? (
          <div className="empty-state">
            {format(parseISO(selectedDate), 'yyyy년 MM월 dd일', { locale: ko })}에<br />
            등록된 할일이 없습니다.
          </div>
        ) : (
          todos.map(todo => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={toggleTodo}
              onEdit={editTodo}
              onDelete={deleteTodo}
            />
          ))
        )}
      </div>

      {history.length > 0 && (
        <div className="history-section">
          <div className="history-title">📜 최근 활동</div>
          {history.map((item, index) => (
            <div key={index} className="history-item">
              {getHistoryText(item)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;