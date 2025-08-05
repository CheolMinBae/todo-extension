// Chrome Extension Storage API를 사용한 로컬 스토리지 관리
export class StorageManager {
  // 특정 날짜의 할일 목록 가져오기
  static async getTodosByDate(date) {
    try {
      const result = await chrome.storage.local.get([`todos_${date}`]);
      return result[`todos_${date}`] || [];
    } catch (error) {
      console.error('할일 목록 가져오기 실패:', error);
      return [];
    }
  }

  // 특정 날짜에 새 할일 추가
  static async addTodo(date, todo) {
    try {
      const currentTodos = await this.getTodosByDate(date);
      const updatedTodos = [...currentTodos, todo];
      await chrome.storage.local.set({ [`todos_${date}`]: updatedTodos });
      return updatedTodos;
    } catch (error) {
      console.error('할일 추가 실패:', error);
      throw error;
    }
  }

  // 특정 날짜의 할일 목록 전체 업데이트
  static async updateTodos(date, todos) {
    try {
      await chrome.storage.local.set({ [`todos_${date}`]: todos });
      return todos;
    } catch (error) {
      console.error('할일 목록 업데이트 실패:', error);
      throw error;
    }
  }

  // 히스토리 가져오기
  static async getHistory() {
    try {
      const result = await chrome.storage.local.get(['history']);
      return result.history || [];
    } catch (error) {
      console.error('히스토리 가져오기 실패:', error);
      return [];
    }
  }

  // 히스토리에 항목 추가
  static async addToHistory(historyItem) {
    try {
      const currentHistory = await this.getHistory();
      const updatedHistory = [...currentHistory, historyItem];
      
      // 히스토리는 최대 100개 항목만 유지
      if (updatedHistory.length > 100) {
        updatedHistory.splice(0, updatedHistory.length - 100);
      }
      
      await chrome.storage.local.set({ history: updatedHistory });
      return updatedHistory;
    } catch (error) {
      console.error('히스토리 추가 실패:', error);
      throw error;
    }
  }

  // 핀 상태 가져오기
  static async getPinStatus() {
    try {
      const result = await chrome.storage.local.get(['pinStatus']);
      return result.pinStatus || false;
    } catch (error) {
      console.error('핀 상태 가져오기 실패:', error);
      return false;
    }
  }

  // 핀 상태 설정
  static async setPinStatus(status) {
    try {
      await chrome.storage.local.set({ pinStatus: status });
      return status;
    } catch (error) {
      console.error('핀 상태 설정 실패:', error);
      throw error;
    }
  }

  // 모든 데이터 가져오기 (디버깅용)
  static async getAllData() {
    try {
      const result = await chrome.storage.local.get(null);
      return result;
    } catch (error) {
      console.error('전체 데이터 가져오기 실패:', error);
      return {};
    }
  }

  // 특정 키의 데이터 삭제
  static async removeData(key) {
    try {
      await chrome.storage.local.remove(key);
    } catch (error) {
      console.error('데이터 삭제 실패:', error);
      throw error;
    }
  }

  // 모든 데이터 삭제 (초기화)
  static async clearAllData() {
    try {
      await chrome.storage.local.clear();
    } catch (error) {
      console.error('모든 데이터 삭제 실패:', error);
      throw error;
    }
  }
}