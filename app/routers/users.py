from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import User
from app.dependencies import get_current_user
from app.services.user_service import UserService

router = APIRouter(tags=["users"])

@router.get("/search")
async def search_users(
    username: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = UserService(db, current_user)
    return await service.search_users(username)