from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import Board, BoardMember, UserRole, User


async def check_board_access(
    board_id: int,
    required_role: UserRole,
    db: AsyncSession,
    current_user: User
) -> bool:
    board = await db.get(Board, board_id)
    if not board:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Board not found")

    if board.owner_id == current_user.id:
        return True

    result = await db.execute(
        select(BoardMember).where(
            BoardMember.board_id == board_id,
            BoardMember.user_id == current_user.id
        )
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You are not a member of this board")

    role_hierarchy = {UserRole.OWNER: 3, UserRole.EDITOR: 2, UserRole.READER: 1}
    if role_hierarchy[member.role] < role_hierarchy[required_role]:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient permissions")
    return True