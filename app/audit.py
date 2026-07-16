from sqlalchemy.ext.asyncio import AsyncSession
from app.models import AuditLog
from typing import Any, Dict, Optional
from datetime import datetime


def serialize_details(details: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if details is None:
        return None
    serialized = {}
    for key, value in details.items():
        if isinstance(value, datetime):
            serialized[key] = value.isoformat()
        elif isinstance(value, dict):
            serialized[key] = serialize_details(value)
        else:
            serialized[key] = value
    return serialized


async def log_action(
    db: AsyncSession,
    user_id: Optional[int],
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    details: Optional[Dict[str, Any]] = None
) -> None:
    log_entry = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=serialize_details(details)
    )
    db.add(log_entry)