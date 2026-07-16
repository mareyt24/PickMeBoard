import { Paper, Typography, Box, IconButton } from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Card } from './Card';

export const Column = ({ column, cards, onAddCard, onDeleteColumn, onEditColumn, onCardClick, isEditor, deleteMode, editMode }) => (
  <Paper sx={{ p: 2, bgcolor: '#f9f9f9', minHeight: 200, display: 'flex', flexDirection: 'column' }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
      <Typography
        variant="h6"
        onClick={() => isEditor && editMode && onEditColumn(column)}
        sx={{
          cursor: isEditor && editMode ? 'pointer' : 'default',
          borderBottom: isEditor && editMode ? '2px dashed #1976d2' : 'none',
        }}
      >
        {column.title}
      </Typography>
      <Box>
        {isEditor && (
          <IconButton size="small" color="primary" onClick={() => onAddCard(column.id)}>
            <Add />
          </IconButton>
        )}
        {isEditor && (
          <IconButton size="small" color="error" onClick={() => onDeleteColumn(column.id)}>
            <Delete />
          </IconButton>
        )}
      </Box>
    </Box>
    <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
      {cards.map(card => (
        <Card
          key={card.id}
          card={card}
          onClick={() => onCardClick(card, column.id)}
          isDeleteMode={deleteMode}
          isEditMode={editMode}
        />
      ))}
    </SortableContext>
  </Paper>
);