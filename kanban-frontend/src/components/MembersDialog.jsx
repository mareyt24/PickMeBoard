import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, TextField, Select, MenuItem, List, ListItem, Typography, IconButton, Chip, Paper } from '@mui/material';
import { Delete, ExitToApp } from '@mui/icons-material';
import { useState } from 'react';

export const MembersDialog = ({
  open,
  onClose,
  members,
  isOwner,
  boardId,
  onAddMember,
  onUpdateRole,
  onRemoveMember,
  onLeaveBoard,
  searchUsers,
}) => {
  const [newUsername, setNewUsername] = useState('');
  const [newRole, setNewRole] = useState('reader');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);

  const handleSearch = async (query) => {
    setNewUsername(query);
    if (query.length >= 2) {
      const results = await searchUsers(query);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  const handleAdd = () => {
    if (selectedUserId) {
      onAddMember(boardId, selectedUserId, newRole);
      setNewUsername('');
      setSearchResults([]);
      setSelectedUserId(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Участники доски</DialogTitle>
      <DialogContent>
        {isOwner && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2">Добавить участника</Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <TextField
                size="small"
                label="Имя пользователя"
                value={newUsername}
                onChange={(e) => handleSearch(e.target.value)}
                sx={{ flexGrow: 1 }}
              />
              <Select
                size="small"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                sx={{ minWidth: 100 }}
              >
                <MenuItem value="reader">Читатель</MenuItem>
                <MenuItem value="editor">Редактор</MenuItem>
              </Select>
              <Button variant="contained" disabled={!selectedUserId} onClick={handleAdd}>
                Добавить
              </Button>
            </Box>
            {searchResults.length > 0 && (
              <Paper sx={{ mt: 1, maxHeight: 100, overflow: 'auto' }}>
                {searchResults.map(u => (
                  <Box
                    key={u.id}
                    sx={{ p: 1, cursor: 'pointer', '&:hover': { bgcolor: '#f0f0f0' } }}
                    onClick={() => {
                      setNewUsername(u.username);
                      setSelectedUserId(u.id);
                      setSearchResults([]);
                    }}
                  >
                    {u.username}
                  </Box>
                ))}
              </Paper>
            )}
          </Box>
        )}
        <List>
          {members.map(m => (
            <ListItem key={m.user_id} sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography>{m.username || `User ${m.user_id}`}</Typography>
              <Box>
                {isOwner && m.role !== 'owner' ? (
                  <>
                    <Select
                      size="small"
                      value={m.role}
                      onChange={(e) => onUpdateRole(boardId, m.user_id, e.target.value)}
                    >
                      <MenuItem value="reader">Читатель</MenuItem>
                      <MenuItem value="editor">Редактор</MenuItem>
                    </Select>
                    <IconButton size="small" color="error" onClick={() => onRemoveMember(boardId, m.user_id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </>
                ) : (
                  <Chip label={m.role} size="small" />
                )}
              </Box>
            </ListItem>
          ))}
        </List>
        {!isOwner && (
          <Box sx={{ mt: 2 }}>
            <Button variant="outlined" color="warning" startIcon={<ExitToApp />} onClick={() => onLeaveBoard(boardId)} fullWidth>
              Покинуть доску
            </Button>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
};