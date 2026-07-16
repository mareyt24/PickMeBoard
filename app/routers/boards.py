from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User, UserRole
from app.dependencies import get_current_user
from app.schemas import BoardCreate, BoardUpdate
from app.services.board_service import BoardService

router = APIRouter()


@router.get("/")
async def get_boards(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.get_boards()


@router.post("/")
async def create_board(
    board_data: BoardCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.create_board(board_data)


@router.put("/{board_id}")
async def update_board(
    board_id: int,
    board_data: BoardUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.update_board(board_id, board_data)


@router.delete("/{board_id}")
async def delete_board(
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    await service.delete_board(board_id)
    return {"message": "Board deleted"}


@router.get("/{board_id}/members")
async def get_board_members(
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.get_members(board_id)


@router.post("/{board_id}/members")
async def add_member(
    board_id: int,
    user_id: int,
    role: UserRole,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.add_member(board_id, user_id, role)


@router.put("/{board_id}/members/{user_id}")
async def update_member_role(
    board_id: int,
    user_id: int,
    role: UserRole,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.update_member_role(board_id, user_id, role)


@router.delete("/{board_id}/members/{user_id}")
async def remove_member(
    board_id: int,
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.remove_member(board_id, user_id)


@router.delete("/{board_id}/members/me")
async def leave_board(
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.leave_board(board_id)


@router.get("/{board_id}/my-role")
async def get_my_role(
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.get_my_role(board_id)


@router.get("/{board_id}/columns")
async def get_board_columns(
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = BoardService(db, current_user)
    return await service.get_board_columns_with_cards(board_id)