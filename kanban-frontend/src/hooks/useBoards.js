import { useState, useEffect } from 'react';
import api from '../services/api';

export const useBoards = (token) => {
  const [boards, setBoards] = useState([]);
  const [boardsData, setBoardsData] = useState({}); // { boardId: [columns] }
  const [roles, setRoles] = useState({}); // { boardId: role }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchBoardsList = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.get('/api/boards/');
      setBoards(res.data);
      setError('');
    } catch (err) {
      setError('Ошибка загрузки списка досок');
    } finally {
      setLoading(false);
    }
  };

  const fetchBoardData = async (boardId) => {
    setLoading(true);
    try {
      const colsRes = await api.get(`/api/columns/?board_id=${boardId}`);
      const cols = colsRes.data;
      for (const col of cols) {
        const cardsRes = await api.get(`/api/cards/?column_id=${col.id}`);
        col.cards = cardsRes.data;
      }
      let role = 'viewer';
      try {
        const roleRes = await api.get(`/api/boards/${boardId}/my-role`);
        role = roleRes.data.role;
      } catch {}
      setBoardsData(prev => ({ ...prev, [boardId]: cols }));
      setRoles(prev => ({ ...prev, [boardId]: role }));
      setError('');
      return cols;
    } catch (err) {
      setError('Ошибка загрузки данных доски');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // CRUD доски
  const createBoard = async (title) => {
    await api.post('/api/boards/', { title });
    await fetchBoardsList();
  };

  const updateBoard = async (boardId, title) => {
    await api.put(`/api/boards/${boardId}`, { title });
    await fetchBoardData(boardId);
    await fetchBoardsList();
  };

  const deleteBoard = async (boardId) => {
    await api.delete(`/api/boards/${boardId}`);
    setBoardsData(prev => {
      const newData = { ...prev };
      delete newData[boardId];
      return newData;
    });
    await fetchBoardsList();
  };

  // CRUD колонки
  const createColumn = async (boardId, title) => {
    await api.post(`/api/columns/?board_id=${boardId}`, { title });
    await fetchBoardData(boardId);
  };

  const updateColumn = async (columnId, title) => {
    await api.put(`/api/columns/${columnId}`, { title });
    // обновим данные доски, где эта колонка есть – упростим: перезагрузим текущую доску
    // но мы не знаем boardId, поэтому лучше перезагрузить все? можно сохранять boardId в состояние.
    // Для простоты передадим коллбэк, но пока перезагрузим все доски (медленно)
    // В реальном проекте лучше хранить boardId в сторе. Для демо сделаем так:
    // мы не знаем, к какой доске принадлежит колонка, поэтому предложим вызывать fetchBoardData снаружи.
    // Но оставим этот метод без автоматической перезагрузки, пусть вызывают снаружи.
  };

  const deleteColumn = async (columnId) => {
    await api.delete(`/api/columns/${columnId}`);
  };

  // CRUD карточки
  const createCard = async (columnId, title, description) => {
    await api.post(`/api/cards/?column_id=${columnId}`, { title, description, order: 0 });
  };

  const updateCard = async (cardId, data) => {
    await api.put(`/api/cards/${cardId}`, data);
  };

  const deleteCard = async (cardId) => {
    await api.delete(`/api/cards/${cardId}`);
  };

  // Перемещение карточки
  const moveCard = async (cardId, newColumnId, newOrder, version) => {
    const res = await api.post(`/api/cards/${cardId}/move`, {
      new_column_id: newColumnId,
      new_order: newOrder,
      version,
    });
    return res.data.version;
  };

  // Участники
  const fetchMembers = async (boardId) => {
    const res = await api.get(`/api/boards/${boardId}/members`);
    return res.data;
  };

  const addMember = async (boardId, userId, role) => {
    await api.post(`/api/boards/${boardId}/members?user_id=${userId}&role=${role}`, {});
  };

  const updateMemberRole = async (boardId, userId, newRole) => {
    await api.put(`/api/boards/${boardId}/members/${userId}?role=${newRole}`, {});
  };

  const removeMember = async (boardId, userId) => {
    await api.delete(`/api/boards/${boardId}/members/${userId}`);
  };

  const leaveBoard = async (boardId) => {
    await api.delete(`/api/boards/${boardId}/members/me`);
  };

  // Поиск пользователей
  const searchUsers = async (query) => {
    if (!query || query.length < 2) return [];
    const res = await api.get(`/api/users/search?username=${query}`);
    return res.data;
  };

  // Загрузка списка досок при монтировании
  useEffect(() => {
    if (token) {
      fetchBoardsList();
    }
  }, [token]);

  return {
    boards,
    boardsData,
    roles,
    loading,
    error,
    fetchBoardsList,
    fetchBoardData,
    createBoard,
    updateBoard,
    deleteBoard,
    createColumn,
    updateColumn,
    deleteColumn,
    createCard,
    updateCard,
    deleteCard,
    moveCard,
    fetchMembers,
    addMember,
    updateMemberRole,
    removeMember,
    leaveBoard,
    searchUsers,
    setBoardsData, // для локального обновления при drag&drop
  };
};