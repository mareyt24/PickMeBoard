from typing import List
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models import BoardColumn, User, UserRole, Board
from app.schemas import ColumnCreate, ColumnUpdate
from app.permissions import check_board_access
from app.audit import log_action


class ColumnService:
    def __init__(self, db: AsyncSession, current_user: User):
        self.db = db
        self.current_user = current_user

    async def get_columns(self, board_id: int) -> List[BoardColumn]:
        board = await self.db.get(Board, board_id)
        if not board:
            raise HTTPException(404, "Board not found")
        await check_board_access(board_id, UserRole.READER, self.db, self.current_user)

        result = await self.db.execute(
            select(BoardColumn)
            .where(BoardColumn.board_id == board_id)
            .order_by(BoardColumn.order)
        )
        return result.scalars().all()

    async def create_column(self, board_id: int, data: ColumnCreate) -> BoardColumn:
        await check_board_access(board_id, UserRole.EDITOR, self.db, self.current_user)

        max_order_result = await self.db.execute(
            select(func.max(BoardColumn.order)).where(BoardColumn.board_id == board_id)
        )
        max_order = max_order_result.scalar() or -1
        new_order = max_order + 1

        column = BoardColumn(
            title=data.title,
            order=new_order,
            board_id=board_id
        )
        self.db.add(column)
        await self.db.flush()

        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='create_column',
            entity_type='column',
            entity_id=column.id,
            details={'title': column.title, 'board_id': board_id}
        )
        await self.db.refresh(column)
        return column

    async def update_column(self, column_id: int, data: ColumnUpdate) -> BoardColumn:
        column = await self._get_column_with_check(column_id, UserRole.EDITOR)
        old_title = column.title
        if data.title is not None:
            column.title = data.title
        if data.order is not None:
            column.order = data.order
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='update_column',
            entity_type='column',
            entity_id=column_id,
            details={'old_title': old_title, 'new_title': column.title, 'order': column.order}
        )
        await self.db.refresh(column)
        return column

    async def delete_column(self, column_id: int) -> None:
        column = await self._get_column_with_check(column_id, UserRole.EDITOR)
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='delete_column',
            entity_type='column',
            entity_id=column_id,
            details={'title': column.title, 'board_id': column.board_id}
        )
        await self.db.delete(column)

    async def _get_column_with_check(self, column_id: int, required_role: UserRole) -> BoardColumn:
        column = await self.db.get(BoardColumn, column_id)
        if not column:
            raise HTTPException(404, "Column not found")
        await check_board_access(column.board_id, required_role, self.db, self.current_user)
        return column