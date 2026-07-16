from typing import List
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import Board, User, BoardMember, UserRole, BoardColumn
from app.schemas import BoardCreate, BoardUpdate
from app.permissions import check_board_access
from app.audit import log_action


class BoardService:
    def __init__(self, db: AsyncSession, current_user: User):
        self.db = db
        self.current_user = current_user

    async def get_boards(self) -> List[Board]:
        result = await self.db.execute(
            select(Board).where(
                (Board.owner_id == self.current_user.id) |
                (Board.members_assoc.any(user_id=self.current_user.id))
            )
        )
        return result.scalars().all()

    async def create_board(self, data: BoardCreate) -> Board:
        board = Board(title=data.title, owner_id=self.current_user.id)
        self.db.add(board)
        await self.db.flush()

        owner_member = BoardMember(
            board_id=board.id,
            user_id=self.current_user.id,
            role=UserRole.OWNER
        )
        self.db.add(owner_member)

        default_columns = ["To Do", "In Progress", "Done"]
        for order, title in enumerate(default_columns):
            col = BoardColumn(title=title, order=order, board_id=board.id)
            self.db.add(col)

        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='create_board',
            entity_type='board',
            entity_id=board.id,
            details={'title': board.title}
        )
        await self.db.refresh(board)
        return board

    async def update_board(self, board_id: int, data: BoardUpdate) -> Board:
        board = await self._get_board_with_check(board_id, UserRole.EDITOR)
        old_title = board.title
        board.title = data.title
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='update_board',
            entity_type='board',
            entity_id=board_id,
            details={'old_title': old_title, 'new_title': data.title}
        )
        await self.db.refresh(board)
        return board

    async def delete_board(self, board_id: int) -> None:
        board = await self.db.get(Board, board_id)
        if not board:
            raise HTTPException(404, "Board not found")
        if board.owner_id != self.current_user.id:
            raise HTTPException(403, "Only owner can delete the board")
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='delete_board',
            entity_type='board',
            entity_id=board_id,
            details={'title': board.title}
        )
        await self.db.delete(board)

    async def get_members(self, board_id: int) -> List[dict]:
        board = await self._get_board_with_check(board_id, UserRole.READER)
        result = await self.db.execute(
            select(BoardMember).where(BoardMember.board_id == board_id)
        )
        members = result.scalars().all()
        output = []
        for m in members:
            user = await self.db.get(User, m.user_id)
            output.append({
                "user_id": m.user_id,
                "username": user.username if user else None,
                "role": m.role.value
            })
        return output

    async def add_member(self, board_id: int, user_id: int, role: UserRole) -> dict:
        await self._check_owner(board_id)
        existing = await self.db.execute(
            select(BoardMember).where(
                BoardMember.board_id == board_id,
                BoardMember.user_id == user_id
            )
        )
        if existing.scalar_one_or_none():
            raise HTTPException(400, "User is already a member")
        member = BoardMember(board_id=board_id, user_id=user_id, role=role)
        self.db.add(member)
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='add_member',
            entity_type='member',
            entity_id=None,
            details={'board_id': board_id, 'user_id': user_id, 'role': role.value}
        )
        return {"message": "Member added"}

    async def update_member_role(self, board_id: int, user_id: int, role: UserRole) -> dict:
        await self._check_owner(board_id)
        board = await self.db.get(Board, board_id)
        if board.owner_id == user_id:
            raise HTTPException(400, "Cannot change owner's role")
        member = await self._get_member(board_id, user_id)
        old_role = member.role
        member.role = role
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='update_member_role',
            entity_type='member',
            entity_id=None,
            details={'board_id': board_id, 'user_id': user_id,
                     'old_role': old_role.value, 'new_role': role.value}
        )
        return {"message": "Role updated"}

    async def remove_member(self, board_id: int, user_id: int) -> dict:
        await self._check_owner(board_id)
        board = await self.db.get(Board, board_id)
        if board.owner_id == user_id:
            raise HTTPException(400, "Cannot remove the owner")
        member = await self._get_member(board_id, user_id)
        await self.db.delete(member)
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='remove_member',
            entity_type='member',
            entity_id=None,
            details={'board_id': board_id, 'user_id': user_id}
        )
        return {"message": "Member removed"}

    async def leave_board(self, board_id: int) -> dict:
        board = await self.db.get(Board, board_id)
        if not board:
            raise HTTPException(404, "Board not found")
        if board.owner_id == self.current_user.id:
            raise HTTPException(400, "Owner cannot leave the board")
        member = await self._get_member(board_id, self.current_user.id)
        await self.db.delete(member)
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='leave_board',
            entity_type='member',
            entity_id=None,
            details={'board_id': board_id}
        )
        return {"message": "You left the board"}

    async def get_my_role(self, board_id: int) -> dict:
        board = await self.db.get(Board, board_id)
        if not board:
            raise HTTPException(404, "Board not found")
        if board.owner_id == self.current_user.id:
            return {"role": "owner"}
        member = await self.db.execute(
            select(BoardMember).where(
                BoardMember.board_id == board_id,
                BoardMember.user_id == self.current_user.id
            )
        )
        member = member.scalar_one_or_none()
        return {"role": member.role.value if member else "viewer"}

    async def get_board_columns_with_cards(self, board_id: int) -> List[BoardColumn]:
        board = await self._get_board_with_check(board_id, UserRole.READER)
        result = await self.db.execute(
            select(BoardColumn)
            .where(BoardColumn.board_id == board_id)
            .order_by(BoardColumn.order)
        )
        columns = result.scalars().all()
        for col in columns:
            await self.db.refresh(col, attribute_names=['cards'])
        return columns

    async def _get_board_with_check(self, board_id: int, required_role: UserRole) -> Board:
        board = await self.db.get(Board, board_id)
        if not board:
            raise HTTPException(404, "Board not found")
        await check_board_access(board_id, required_role, self.db, self.current_user)
        return board

    async def _check_owner(self, board_id: int) -> None:
        board = await self.db.get(Board, board_id)
        if not board:
            raise HTTPException(404, "Board not found")
        if board.owner_id != self.current_user.id:
            raise HTTPException(403, "Only owner can perform this action")

    async def _get_member(self, board_id: int, user_id: int) -> BoardMember:
        result = await self.db.execute(
            select(BoardMember).where(
                BoardMember.board_id == board_id,
                BoardMember.user_id == user_id
            )
        )
        member = result.scalar_one_or_none()
        if not member:
            raise HTTPException(404, "Member not found")
        return member