from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import User


class UserService:
    def __init__(self, db: AsyncSession, current_user: User):
        self.db = db
        self.current_user = current_user

    async def search_users(self, username: str) -> List[dict]:
        if not username.strip():
            return []
        result = await self.db.execute(
            select(User).where(
                User.username.ilike(f"%{username}%"),
                User.id != self.current_user.id
            ).limit(10)
        )
        users = result.scalars().all()
        return [{"id": u.id, "username": u.username} for u in users]