import { Box, Typography, Button, Grid, Paper, CircularProgress, Alert } from '@mui/material';
import { Add } from '@mui/icons-material';

export const BoardList = ({ boards, loading, error, onSelectBoard, onCreateBoard, onLogout }) => (
  <Box sx={{ mt: 4 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
      <Typography variant="h4">Мои доски</Typography>
      <Box>
        <Button variant="contained" startIcon={<Add />} onClick={onCreateBoard} sx={{ mr: 1 }}>
          Создать доску
        </Button>
        <Button variant="outlined" color="error" onClick={onLogout}>Выйти</Button>
      </Box>
    </Box>
    {loading && <CircularProgress />}
    {error && <Alert severity="error">{error}</Alert>}
    <Grid container spacing={2}>
      {boards.map(board => (
        <Grid item xs={12} sm={6} key={board.id}>
          <Paper
            sx={{ p: 2, cursor: 'pointer', '&:hover': { bgcolor: '#f0f0f0' } }}
            onClick={() => onSelectBoard(board.id)}
          >
            <Typography variant="h6">{board.title}</Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>
  </Box>
);