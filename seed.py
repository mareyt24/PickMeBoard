import asyncio
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import User, Board, BoardColumn, Card, BoardMember, UserRole
from app.auth import get_password_hash

async def seed():
    async with AsyncSessionLocal() as db:
        # 1. Пользователи
        admin = User(username="admin", hashed_password=get_password_hash("admin123"))
        editor = User(username="editor", hashed_password=get_password_hash("editor123"))
        reader = User(username="reader", hashed_password=get_password_hash("reader123"))
        user4 = User(username="user4", hashed_password=get_password_hash("user4123"))
        db.add_all([admin, editor, reader, user4])
        await db.commit()
        for u in [admin, editor, reader, user4]:
            await db.refresh(u)

        # 2. Доски
        board1 = Board(title="Проект Kanban", owner_id=admin.id)
        board2 = Board(title="Личная доска", owner_id=admin.id)
        board3 = Board(title="Рабочий спринт", owner_id=editor.id)
        board4 = Board(title="Тестовая доска", owner_id=reader.id)
        db.add_all([board1, board2, board3, board4])
        await db.commit()
        for b in [board1, board2, board3, board4]:
            await db.refresh(b)

        # 3. Участники с ролями
        db.add_all([
            BoardMember(board_id=board1.id, user_id=editor.id, role=UserRole.EDITOR),
            BoardMember(board_id=board1.id, user_id=reader.id, role=UserRole.READER),
            BoardMember(board_id=board2.id, user_id=user4.id, role=UserRole.EDITOR),
            BoardMember(board_id=board3.id, user_id=admin.id, role=UserRole.OWNER),  # админ – совладелец
        ])
        await db.commit()

        # 4. Колонки и карточки для board1
        cols_b1 = [
            BoardColumn(title="To Do", order=0, board_id=board1.id),
            BoardColumn(title="In Progress", order=1, board_id=board1.id),
            BoardColumn(title="Done", order=2, board_id=board1.id),
        ]
        db.add_all(cols_b1)
        await db.commit()
        for col in cols_b1:
            await db.refresh(col)

        cards_b1 = [
            Card(title="Изучить FastAPI", description="Документация", order=0, column_id=cols_b1[0].id, assignee_id=editor.id),
            Card(title="Настроить БД", order=1, column_id=cols_b1[0].id),
            Card(title="Написать JWT", order=0, column_id=cols_b1[1].id, assignee_id=admin.id),
            Card(title="Сделать CRUD досок", order=1, column_id=cols_b1[1].id),
            Card(title="Создать проект", order=0, column_id=cols_b1[2].id),
            Card(title="Установить зависимости", order=1, column_id=cols_b1[2].id),
        ]
        db.add_all(cards_b1)
        await db.commit()

        # 5. Колонки и карточки для board2
        cols_b2 = [
            BoardColumn(title="Планы", order=0, board_id=board2.id),
            BoardColumn(title="В процессе", order=1, board_id=board2.id),
        ]
        db.add_all(cols_b2)
        await db.commit()
        for col in cols_b2:
            await db.refresh(col)

        cards_b2 = [
            Card(title="Купить продукты", order=0, column_id=cols_b2[0].id),
            Card(title="Заплатить за интернет", order=1, column_id=cols_b2[0].id),
            Card(title="Сделать зарядку", order=0, column_id=cols_b2[1].id),
        ]
        db.add_all(cards_b2)
        await db.commit()

        print("✅ База заполнена тестовыми данными! Пользователи: admin/editor/reader/user4 (пароль: <имя>123)")

if __name__ == "__main__":
    asyncio.run(seed())