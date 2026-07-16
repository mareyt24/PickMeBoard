from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User
from app.dependencies import get_current_user
from app.schemas import CardCreate, CardUpdate, CardMoveRequest
from app.services.card_service import CardService

router = APIRouter(tags=["cards"])

@router.post("/")
async def create_card(
    column_id: int,
    card_data: CardCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = CardService(db, current_user)
    return await service.create(column_id, card_data)

@router.put("/{card_id}")
async def update_card(
    card_id: int,
    card_data: CardUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = CardService(db, current_user)
    return await service.update(card_id, card_data)

@router.post("/{card_id}/move")
async def move_card(
    card_id: int,
    req: CardMoveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = CardService(db, current_user)
    return await service.move(card_id, req)

@router.delete("/{card_id}")
async def delete_card(
    card_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = CardService(db, current_user)
    await service.delete(card_id)
    return {"message": "Card deleted"}

@router.get("/")
async def get_cards(
    column_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = CardService(db, current_user)
    return await service.get_cards_for_column(column_id)