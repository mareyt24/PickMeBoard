from typing import List
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from app.models import Card, BoardColumn, User, UserRole
from app.schemas import CardCreate, CardUpdate, CardMoveRequest
from app.permissions import check_board_access
from app.audit import log_action


class CardService:
    def __init__(self, db: AsyncSession, current_user: User):
        self.db = db
        self.current_user = current_user

    async def create(self, column_id: int, data: CardCreate) -> Card:
        column = await self.db.get(BoardColumn, column_id)
        if not column:
            raise HTTPException(404, "Column not found")
        await check_board_access(column.board_id, UserRole.EDITOR, self.db, self.current_user)

        new_card = Card(
            title=data.title,
            description=data.description or "",
            order=data.order or 0,
            column_id=column_id,
            assignee_id=data.assignee_id,
            due_date=data.due_date,
        )
        self.db.add(new_card)
        await self.db.flush()

        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='create_card',
            entity_type='card',
            entity_id=new_card.id,
            details={'title': new_card.title, 'column_id': column_id}
        )
        await self.db.refresh(new_card)
        return new_card

    async def update(self, card_id: int, data: CardUpdate) -> Card:
        card = await self._get_card_with_check(card_id, UserRole.EDITOR)
        for field, value in data.dict(exclude_unset=True).items():
            setattr(card, field, value)
        card.version += 1

        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='update_card',
            entity_type='card',
            entity_id=card_id,
            details=data.dict(exclude_unset=True)
        )
        await self.db.refresh(card)
        return card

    async def move(self, card_id: int, req: CardMoveRequest) -> dict:
        card = await self._get_card_with_check(card_id, UserRole.EDITOR)
        if card.version != req.version:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Card was modified by another user. Refresh and try again."
            )

        old_column_id = card.column_id
        old_order = card.order

        if card.column_id == req.new_column_id:
            await self._reorder_within_same_column(card, req.new_order)
        else:
            await self._reorder_between_columns(card, req.new_column_id, req.new_order)

        card.version += 1
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='move_card',
            entity_type='card',
            entity_id=card_id,
            details={
                'from_column_id': old_column_id,
                'to_column_id': req.new_column_id,
                'new_order': req.new_order,
                'old_order': old_order
            }
        )
        await self.db.refresh(card)
        return {
            "id": card.id,
            "version": card.version,
            "order": card.order,
            "column_id": card.column_id
        }

    async def delete(self, card_id: int) -> None:
        card = await self._get_card_with_check(card_id, UserRole.EDITOR)
        await log_action(
            db=self.db,
            user_id=self.current_user.id,
            action='delete_card',
            entity_type='card',
            entity_id=card_id,
            details={'title': card.title, 'column_id': card.column_id}
        )
        await self.db.delete(card)

    async def get_cards_for_column(self, column_id: int) -> List[Card]:
        column = await self.db.get(BoardColumn, column_id)
        if not column:
            raise HTTPException(404, "Column not found")
        await check_board_access(column.board_id, UserRole.READER, self.db, self.current_user)

        result = await self.db.execute(
            select(Card).where(Card.column_id == column_id).order_by(Card.order)
        )
        return result.scalars().all()

    async def _get_card_with_check(self, card_id: int, required_role: UserRole) -> Card:
        card = await self.db.get(Card, card_id)
        if not card:
            raise HTTPException(404, "Card not found")
        column = await self.db.get(BoardColumn, card.column_id)
        if not column:
            raise HTTPException(404, "Column not found")
        await check_board_access(column.board_id, required_role, self.db, self.current_user)
        return card

    async def _reorder_within_same_column(self, card: Card, new_order: int):
        if card.order < new_order:
            await self.db.execute(
                update(Card)
                .where(
                    Card.column_id == card.column_id,
                    Card.id != card.id,
                    Card.order > card.order,
                    Card.order <= new_order
                )
                .values(order=Card.order - 1)
            )
        else:
            await self.db.execute(
                update(Card)
                .where(
                    Card.column_id == card.column_id,
                    Card.id != card.id,
                    Card.order >= new_order,
                    Card.order < card.order
                )
                .values(order=Card.order + 1)
            )
        card.order = new_order

    async def _reorder_between_columns(self, card: Card, new_column_id: int, new_order: int):
        await self.db.execute(
            update(Card)
            .where(
                Card.column_id == card.column_id,
                Card.order > card.order
            )
            .values(order=Card.order - 1)
        )
        await self.db.execute(
            update(Card)
            .where(
                Card.column_id == new_column_id,
                Card.order >= new_order
            )
            .values(order=Card.order + 1)
        )
        card.column_id = new_column_id
        card.order = new_order