import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Typography, Chip, Paper } from '@mui/material';

export const Card = ({ card, onClick, isDeleteMode, isEditMode }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: card.id,
    data: { card },
    disabled: isDeleteMode || isEditMode,
  });

  let bgColor = '#fff';
  let border = 'none';
  let cursor = 'grab';
  if (isDeleteMode) {
    bgColor = '#fff3f3';
    border = '2px dashed #f44336';
    cursor = 'pointer';
  } else if (isEditMode) {
    bgColor = '#f0f7ff';
    border = '2px dashed #1976d2';
    cursor = 'pointer';
  }

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    cursor,
    padding: '12px',
    marginBottom: '8px',
    backgroundColor: bgColor,
    borderRadius: '8px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    border,
  };

  return (
    <Paper
      ref={setNodeRef}
      style={style}
      {...(isDeleteMode || isEditMode ? {} : { ...attributes, ...listeners })}
      onClick={() => (isDeleteMode || isEditMode) && onClick(card)}
      elevation={0}
    >
      <Typography variant="body2" fontWeight={500}>
        {card.title}
        {card.description && (
          <Typography variant="caption" color="textSecondary" display="block" sx={{ mt: 0.5 }}>
            {card.description}
          </Typography>
        )}
        {card.due_date && (
          <Chip size="small" label={new Date(card.due_date).toLocaleDateString()} sx={{ mt: 1 }} />
        )}
      </Typography>
    </Paper>
  );
};