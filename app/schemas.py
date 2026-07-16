from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from app.models import UserRole


# === Auth ===
class UserCreate(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


# === Boards ===
class BoardCreate(BaseModel):
    title: str


class BoardUpdate(BaseModel):
    title: str


# === Columns ===
class ColumnCreate(BaseModel):
    title: str
    order: int = 0


class ColumnUpdate(BaseModel):
    title: Optional[str] = None
    order: Optional[int] = None


# === Cards ===
class CardCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    order: int = 0
    assignee_id: Optional[int] = None
    due_date: Optional[datetime] = None


class CardUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    assignee_id: Optional[int] = None


class CardMoveRequest(BaseModel):
    new_column_id: int
    new_order: int
    version: int  # optimistic locking


# === Comments ===
class CommentCreate(BaseModel):
    text: str


# === Members (участники досок) ===
class MemberAdd(BaseModel):
    user_id: int
    role: UserRole


class MemberUpdate(BaseModel):
    role: UserRole