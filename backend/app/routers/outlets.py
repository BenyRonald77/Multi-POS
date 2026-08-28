from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.database import get_db
from app.models.outlet import Outlet
from app.models.user import User
from app.auth.dependencies import get_current_user
from app.schemas.product import OutletResponse

router = APIRouter(prefix="/outlets", tags=["Outlets"])


@router.get("", response_model=List[OutletResponse])
async def list_outlets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List outlets. Admin sees all, others see only their own."""
    if current_user.role.value == "admin":
        result = await db.execute(select(Outlet).order_by(Outlet.name))
    else:
        result = await db.execute(
            select(Outlet).where(Outlet.id == current_user.outlet_id)
        )
    return result.scalars().all()
