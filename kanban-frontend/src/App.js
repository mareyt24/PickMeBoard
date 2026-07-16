import { useState } from 'react';
import { Container } from '@mui/material';
import { useAuth } from './hooks/useAuth';
import { useBoards } from './hooks/useBoards';
import { LoginForm } from './components/LoginForm';
import { BoardList } from './components/BoardList';
import { BoardView } from './components/BoardView';
import { NotificationSnackbar } from './components/NotificationSnackbar';

function App() {
  const { token, login, logout } = useAuth();
  const {
    boards,
    boardsData,
    roles,
    loading,
    error,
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
    setBoardsData,
  } = useBoards(token);

  const [selectedBoardId, setSelectedBoardId] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  const showSnackbar = (msg, severity = 'info') => setSnackbar({ open: true, message: msg, severity });
  const closeSnackbar = () => setSnackbar({ open: false, message: '', severity: 'info' });

  // Обработчик логина с уведомлением
  const handleLogin = async (username, password) => {
    const result = await login(username, password);
    if (result.success) {
      showSnackbar('Вход выполнен', 'success');
    } else {
      showSnackbar(result.error, 'error');
    }
    return result;
  };

  // Обёртки для CRUD с уведомлениями
  const wrapWithNotify = (fn, successMsg, errorMsg) => async (...args) => {
    try {
      await fn(...args);
      showSnackbar(successMsg, 'success');
    } catch (err) {
      showSnackbar(errorMsg, 'error');
      throw err;
    }
  };

  const handleCreateBoard = wrapWithNotify(createBoard, 'Доска создана', 'Ошибка создания доски');
  const handleUpdateBoard = wrapWithNotify(updateBoard, 'Доска обновлена', 'Ошибка обновления доски');
  const handleDeleteBoard = wrapWithNotify(deleteBoard, 'Доска удалена', 'Ошибка удаления доски');
  const handleCreateColumn = wrapWithNotify(createColumn, 'Колонка создана', 'Ошибка создания колонки');
  const handleUpdateColumn = wrapWithNotify(updateColumn, 'Колонка обновлена', 'Ошибка обновления колонки');
  const handleDeleteColumn = wrapWithNotify(deleteColumn, 'Колонка удалена', 'Ошибка удаления колонки');
  const handleCreateCard = wrapWithNotify(createCard, 'Карточка создана', 'Ошибка создания карточки');
  const handleUpdateCard = wrapWithNotify(updateCard, 'Карточка обновлена', 'Ошибка обновления карточки');
  const handleDeleteCard = wrapWithNotify(deleteCard, 'Карточка удалена', 'Ошибка удаления карточки');

  if (!token) {
    return <LoginForm onLogin={handleLogin} error={error} />;
  }

  if (!selectedBoardId) {
    return (
      <Container maxWidth="md">
        <BoardList
          boards={boards}
          loading={loading}
          error={error}
          onSelectBoard={(id) => {
            setSelectedBoardId(id);
            fetchBoardData(id);
          }}
          onCreateBoard={() => {
            const title = prompt('Введите название доски:');
            if (title) handleCreateBoard(title);
          }}
          onLogout={logout}
        />
        <NotificationSnackbar {...snackbar} onClose={closeSnackbar} />
      </Container>
    );
  }

  const currentBoard = boards.find(b => b.id === selectedBoardId);
  const columns = boardsData[selectedBoardId] || [];
  const role = roles[selectedBoardId] || 'viewer';

  return (
    <Container maxWidth="xl">
      <BoardView
        boardId={selectedBoardId}
        boardTitle={currentBoard?.title}
        columns={columns}
        role={role}
        loading={loading}
        error={error}
        onBack={() => setSelectedBoardId(null)}
        onLogout={logout}
        onUpdateBoard={handleUpdateBoard}
        onDeleteBoard={handleDeleteBoard}
        onCreateColumn={handleCreateColumn}
        onUpdateColumn={handleUpdateColumn}
        onDeleteColumn={handleDeleteColumn}
        onCreateCard={handleCreateCard}
        onUpdateCard={handleUpdateCard}
        onDeleteCard={handleDeleteCard}
        onMoveCard={moveCard}
        fetchBoardData={fetchBoardData}
        fetchMembers={fetchMembers}
        addMember={addMember}
        updateMemberRole={updateMemberRole}
        removeMember={removeMember}
        leaveBoard={leaveBoard}
        searchUsers={searchUsers}
        setBoardsData={setBoardsData}
      />
      <NotificationSnackbar {...snackbar} onClose={closeSnackbar} />
    </Container>
  );
}

export default App;