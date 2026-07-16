import enum
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text, Enum, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class UserRole(str, enum.Enum):
    OWNER = "owner"
    EDITOR = "editor"
    READER = "reader"


class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    hashed_password = Column(String(128), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    owned_boards = relationship("Board", back_populates="owner", cascade="all, delete")
    board_assoc = relationship("BoardMember", back_populates="user", cascade="all, delete-orphan")
    assigned_cards = relationship("Card", foreign_keys="Card.assignee_id", back_populates="assignee")


class Board(Base):
    __tablename__ = 'boards'
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    owner_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = Column(Integer, default=1)

    owner = relationship("User", back_populates="owned_boards")
    members_assoc = relationship("BoardMember", back_populates="board", cascade="all, delete-orphan")
    columns = relationship("BoardColumn", back_populates="board", cascade="all, delete-orphan")


class BoardMember(Base):
    __tablename__ = 'board_members'
    board_id = Column(Integer, ForeignKey('boards.id', ondelete='CASCADE'), primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True)
    role = Column(Enum(UserRole), default=UserRole.READER)

    board = relationship("Board", back_populates="members_assoc")
    user = relationship("User", back_populates="board_assoc")


class BoardColumn(Base):
    __tablename__ = 'columns'
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(50), nullable=False)
    order = Column(Integer, nullable=False)
    board_id = Column(Integer, ForeignKey('boards.id', ondelete='CASCADE'), nullable=False)

    board = relationship("Board", back_populates="columns")
    cards = relationship("Card", back_populates="column", cascade="all, delete-orphan")


class Card(Base):
    __tablename__ = 'cards'
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    description = Column(Text, default='')
    order = Column(Integer, nullable=False)
    due_date = Column(DateTime(timezone=True), nullable=True)
    column_id = Column(Integer, ForeignKey('columns.id', ondelete='CASCADE'), nullable=False)
    assignee_id = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    version = Column(Integer, default=1)

    column = relationship("BoardColumn", back_populates="cards")
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_cards")
    comments = relationship("Comment", back_populates="card", cascade="all, delete-orphan")


class Comment(Base):
    __tablename__ = 'comments'
    id = Column(Integer, primary_key=True, index=True)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    card_id = Column(Integer, ForeignKey('cards.id', ondelete='CASCADE'), nullable=False)
    author_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)

    card = relationship("Card", back_populates="comments")
    author = relationship("User")


class AuditLog(Base):
    __tablename__ = 'audit_logs'
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(JSON, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", foreign_keys=[user_id])