import { useState, useEffect } from 'react';
import { Box, Typography, Button, Chip, Grid, CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material';
import { Delete as DeleteIcon, Add as AddIcon, Cancel as CancelIcon, Edit as EditIcon } from '@mui/icons-material';
import { DndContext, closestCenter, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { Column } from './Column';
import { ConfirmDialog } from './ConfirmDialog';
import { MembersDialog } from './MembersDialog';

export const BoardView = ({
  boardId,
  boardTitle,
  columns,
  role,
  loading,
  error,
  onBack,
  onLogout,
  onUpdateBoard,
  onDeleteBoard,
  onCreateColumn,
  onUpdateColumn,
  onDeleteColumn,
  onCreateCard,
  onUpdateCard,
  onDeleteCard,
  onMoveCard,
  fetchBoardData,
  fetchMembers,
  addMember,
  updateMemberRole,
  removeMember,
  leaveBoard,
  searchUsers,
  setBoardsData, // для локального обновления после drag
}) => {
  const sensors = useSensors(useSensor(PointerSensor));
  const [deleteMode, setDeleteMode] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [membersList, setMembersList] = useState([]);

  // модалки для создания/редактирования
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState(''); // 'board','column','card'
  const [dialogTitle, setDialogTitle] = useState('');
  const [dialogDescription, setDialogDescription] = useState('');
  const [dialogDueDate, setDialogDueDate] = useState('');
  const [dialogTargetId, setDialogTargetId] = useState(null);
  const [dialogColumnId, setDialogColumnId] = useState(null);

  // ConfirmDialog
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const isOwner = role === 'owner';
  const isEditor = role === 'editor' || isOwner;

  // Загрузка участников при открытии диалога
  const handleMembersOpen = async () => {
    setMembersOpen(true);
    const data = await fetchMembers(boardId);
    setMembersList(data);
  };

  // Drag & Drop
  const handleDragEnd = async (event) => {
    if (deleteMode || editMode) return;
    const { active, over } = event;
    if (!over) return;
    const activeCard = active.data.current?.card;
    if (!activeCard) return;

    // Определяем новую колонку и позицию
    let newColumnId = null;
    let newOrder = 0;
    // Ищем, куда перетащили: если над колонкой – в конец, если над карточкой – после неё
    const overCol = columns.find(c => c.id === over.id);
    if (overCol) {
      newColumnId = overCol.id;
      newOrder = overCol.cards.length;
    } else {
      const overCard = over.data.current?.card;
      if (overCard) {
        for (const col of columns) {
          const idx = col.cards.findIndex(c => c.id === overCard.id);
          if (idx !== -1) {
            newColumnId = col.id;
            newOrder = idx;
            break;
          }
        }
      }
    }
    if (newColumnId === null) return;

    try {
      const newVersion = await onMoveCard(activeCard.id, newColumnId, newOrder, activeCard.version);
      // Локально обновляем состояние (оптимистично)
      setBoardsData(prev => {
        const newData = { ...prev };
        const boardCols = newData[boardId];
        if (!boardCols) return prev;
        // Удаляем карточку из старой колонки
        let cardToMove = null;
        for (const col of boardCols) {
          const idx = col.cards.findIndex(c => c.id === activeCard.id);
          if (idx !== -1) {
            cardToMove = col.cards[idx];
            col.cards.splice(idx, 1);
            break;
          }
        }
        if (!cardToMove) return prev;
        cardToMove.column_id = newColumnId;
        cardToMove.order = newOrder;
        cardToMove.version = newVersion;
        const targetCol = boardCols.find(c => c.id === newColumnId);
        if (!targetCol) return prev;
        targetCol.cards.splice(newOrder, 0, cardToMove);
        return newData;
      });
    } catch (err) {
      if (err.response?.status === 409) {
        alert('Карточка изменена другим пользователем. Данные обновлены.');
        fetchBoardData(boardId);
      } else {
        alert('Ошибка перемещения');
      }
    }
  };

  // --- Обработчики кликов для режимов удаления/редактирования ---
  const handleCardClick = (card, columnId) => {
    if (editMode) {
      setEditMode(false);
      openCardEditDialog(card, columnId);
    } else if (deleteMode) {
      setConfirmOpen(true);
      setConfirmAction(() => () => onDeleteCard(card.id).then(() => fetchBoardData(boardId)));
    }
  };

  const handleColumnClick = (col) => {
    if (editMode) {
      setEditMode(false);
      openColumnEditDialog(col);
    }
  };

  const handleBoardTitleClick = () => {
    if (editMode && isEditor) {
      setEditMode(false);
      openBoardEditDialog();
    }
  };

  // --- Диалоги создания/редактирования ---
  const openBoardEditDialog = () => {
    setDialogType('board');
    setDialogTitle(boardTitle || '');
    setDialogTargetId(boardId);
    setDialogOpen(true);
  };

  const openColumnEditDialog = (col) => {
    setDialogType('column');
    setDialogTitle(col.title);
    setDialogTargetId(col.id);
    setDialogOpen(true);
  };

  const openCardEditDialog = (card, columnId) => {
    setDialogType('card');
    setDialogTitle(card.title);
    setDialogDescription(card.description || '');
    setDialogDueDate(card.due_date || '');
    setDialogTargetId(card.id);
    setDialogColumnId(columnId);
    setDialogOpen(true);
  };

  const openCreateCardDialog = (columnId) => {
    setDialogType('card');
    setDialogTitle('');
    setDialogDescription('');
    setDialogDueDate('');
    setDialogTargetId(null);
    setDialogColumnId(columnId);
    setDialogOpen(true);
  };

  const openCreateColumnDialog = () => {
    setDialogType('column');
    setDialogTitle('');
    setDialogTargetId(null);
    setDialogOpen(true);
  };

  const closeDialog = () => setDialogOpen(false);

  const submitDialog = async () => {
    if (dialogType === 'board') {
      await onUpdateBoard(dialogTargetId, dialogTitle);
      await fetchBoardData(boardId);
    } else if (dialogType === 'column') {
      if (dialogTargetId) {
        await onUpdateColumn(dialogTargetId, dialogTitle);
      } else {
        await onCreateColumn(boardId, dialogTitle);
      }
      await fetchBoardData(boardId);
    } else if (dialogType === 'card') {
      const data = { title: dialogTitle, description: dialogDescription };
      if (dialogDueDate) data.due_date = dialogDueDate;
      if (dialogTargetId) {
        await onUpdateCard(dialogTargetId, data);
      } else {
        await onCreateCard(dialogColumnId, dialogTitle, dialogDescription);
      }
      await fetchBoardData(boardId);
    }
    closeDialog();
  };

  // Подтверждение удаления
  const handleConfirm = () => {
    confirmAction && confirmAction();
    setConfirmOpen(false);
    setConfirmAction(null);
  };

  return (
    <Box sx={{ mt: 4 }}>
      {/* Верхняя панель */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography
            variant="h4"
            onClick={handleBoardTitleClick}
            sx={{
              cursor: isEditor && editMode ? 'pointer' : 'default',
              borderBottom: isEditor && editMode ? '2px dashed #1976d2' : 'none',
            }}
          >
            {boardTitle}
          </Typography>
          <Chip label={`Роль: ${role}`} color={isOwner ? 'primary' : isEditor ? 'success' : 'default'} />
          {isOwner && (
            <Button variant="outlined" onClick={handleMembersOpen}>
              Участники
            </Button>
          )}
          {isEditor && (
            <>
              <Button
                variant={deleteMode ? 'contained' : 'outlined'}
                color="error"
                startIcon={deleteMode ? <CancelIcon /> : <DeleteIcon />}
                onClick={() => { setDeleteMode(!deleteMode); if (editMode) setEditMode(false); }}
              >
                {deleteMode ? 'Отмена' : 'Удалить карточки'}
              </Button>
              <Button
                variant={editMode ? 'contained' : 'outlined'}
                color="primary"
                startIcon={editMode ? <CancelIcon /> : <EditIcon />}
                onClick={() => { setEditMode(!editMode); if (deleteMode) setDeleteMode(false); }}
              >
                {editMode ? 'Отмена' : 'Редактировать'}
              </Button>
              <Button variant="outlined" startIcon={<AddIcon />} onClick={openCreateColumnDialog}>
                Добавить колонку
              </Button>
            </>
          )}
          {isOwner && (
            <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => onDeleteBoard(boardId).then(() => onBack())}>
              Удалить доску
            </Button>
          )}
        </Box>
        <Box>
          <Button variant="outlined" sx={{ mr: 2 }} onClick={onBack}>← Назад</Button>
          <Button variant="outlined" color="error" onClick={onLogout}>Выйти</Button>
        </Box>
      </Box>

      {deleteMode && <Alert severity="info" sx={{ mb: 2 }}>Режим удаления: нажмите на карточку для удаления.</Alert>}
      {editMode && <Alert severity="info" sx={{ mb: 2 }}>Режим редактирования: нажмите на название доски, колонки или на карточку для редактирования.</Alert>}
      {loading && <CircularProgress />}
      {error && <Alert severity="error">{error}</Alert>}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <Grid container spacing={2}>
          {columns.map(col => (
            <Grid item xs={12} md={4} key={col.id}>
              <Column
                column={col}
                cards={col.cards}
                onAddCard={openCreateCardDialog}
                onDeleteColumn={() => {
                  setConfirmOpen(true);
                  setConfirmAction(() => () => onDeleteColumn(col.id).then(() => fetchBoardData(boardId)));
                }}
                onEditColumn={handleColumnClick}
                onCardClick={handleCardClick}
                isEditor={isEditor}
                deleteMode={deleteMode}
                editMode={editMode}
              />
            </Grid>
          ))}
        </Grid>
      </DndContext>

      {/* Диалог создания/редактирования */}
      <Dialog open={dialogOpen} onClose={closeDialog}>
        <DialogTitle>
          {dialogType === 'board' && (dialogTargetId ? 'Редактировать доску' : 'Создать доску')}
          {dialogType === 'column' && (dialogTargetId ? 'Редактировать колонку' : 'Создать колонку')}
          {dialogType === 'card' && (dialogTargetId ? 'Редактировать карточку' : 'Создать карточку')}
        </DialogTitle>
        <DialogContent>
          {dialogType === 'board' && (
            <TextField
              autoFocus
              fullWidth
              label="Название"
              value={dialogTitle}
              onChange={e => setDialogTitle(e.target.value)}
            />
          )}
          {dialogType === 'column' && (
            <TextField
              autoFocus
              fullWidth
              label="Название"
              value={dialogTitle}
              onChange={e => setDialogTitle(e.target.value)}
            />
          )}
          {dialogType === 'card' && (
            <>
              <TextField
                autoFocus
                fullWidth
                label="Название"
                value={dialogTitle}
                onChange={e => setDialogTitle(e.target.value)}
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                label="Описание"
                value={dialogDescription}
                onChange={e => setDialogDescription(e.target.value)}
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                label="Дедлайн"
                type="datetime-local"
                value={dialogDueDate}
                onChange={e => setDialogDueDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>Отмена</Button>
          <Button onClick={submitDialog} variant="contained">
            {dialogTargetId ? 'Сохранить' : 'Создать'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог участников */}
      <MembersDialog
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        members={membersList}
        isOwner={isOwner}
        boardId={boardId}
        onAddMember={addMember}
        onUpdateRole={updateMemberRole}
        onRemoveMember={removeMember}
        onLeaveBoard={leaveBoard}
        searchUsers={searchUsers}
      />

      {/* Подтверждение удаления */}
      <ConfirmDialog
        open={confirmOpen}
        title="Подтверждение удаления"
        message="Вы уверены, что хотите удалить этот элемент?"
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </Box>
  );
};