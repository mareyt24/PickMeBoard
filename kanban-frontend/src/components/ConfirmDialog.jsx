import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';

export const ConfirmDialog = ({ open, title, message, onConfirm, onCancel }) => (
  <Dialog open={open} onClose={onCancel}>
    <DialogTitle>{title || 'Подтверждение'}</DialogTitle>
    <DialogContent>
      <DialogContentText>{message || 'Вы уверены?'}</DialogContentText>
    </DialogContent>
    <DialogActions>
      <Button onClick={onCancel}>Отмена</Button>
      <Button onClick={onConfirm} color="error" variant="contained">Удалить</Button>
    </DialogActions>
  </Dialog>
);