from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User
from app.dependencies import get_current_user
from app.schemas import ColumnCreate, ColumnUpdate
from app.services.column_service import ColumnService

router = APIRouter()

@router.get("/")
async def get_columns(
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = ColumnService(db, current_user)
    return await service.get_columns(board_id)

@router.post("/")
async def create_column(
    column_data: ColumnCreate,
    board_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = ColumnService(db, current_user)
    return await service.create_column(board_id, column_data)

@router.put("/{column_id}")
async def update_column(
    column_id: int,
    column_data: ColumnUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = ColumnService(db, current_user)
    return await service.update_column(column_id, column_data)

@router.delete("/{column_id}")
async def delete_column(
    column_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = ColumnService(db, current_user)
    await service.delete_column(column_id)
    return {"message": "Column deleted"}