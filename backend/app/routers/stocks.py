from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from typing import List

from app.database import get_db
from app.models.stock import Stock
from app.models.product import Product
from app.models.user import User
from app.auth.dependencies import get_current_user
from app.schemas.product import StockResponse, StockUpdate
from app.services.cache import cache_get, cache_set, invalidate_outlet_cache

router = APIRouter(tags=["Stocks"])


@router.get("/outlets/{outlet_id}/stock", response_model=List[StockResponse])
async def get_outlet_stock(
    outlet_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get stock for a specific outlet. Non-admin can only see own outlet."""
    if current_user.role.value != "admin" and current_user.outlet_id != outlet_id:
        raise HTTPException(status_code=403, detail="Anda hanya bisa melihat stok outlet sendiri")

    # Try cache
    cache_key = f"stock:outlet:{outlet_id}"
    cached = await cache_get(cache_key)
    if cached:
        return cached

    result = await db.execute(
        select(Stock)
        .options(joinedload(Stock.product))
        .where(Stock.outlet_id == outlet_id)
        .order_by(Stock.product_id)
    )
    stocks = result.unique().scalars().all()

    response = [
        StockResponse(
            id=s.id,
            product_id=s.product_id,
            product_name=s.product.name,
            product_sku=s.product.sku,
            outlet_id=s.outlet_id,
            quantity=s.quantity,
        )
        for s in stocks
    ]

    await cache_set(cache_key, [r.model_dump() for r in response])
    return response


@router.put("/outlets/{outlet_id}/stock/{product_id}", response_model=StockResponse)
async def update_stock(
    outlet_id: int,
    product_id: int,
    data: StockUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update stock quantity for a product in an outlet. Manager/Admin only."""
    if current_user.role.value == "kasir":
        raise HTTPException(status_code=403, detail="Kasir tidak bisa mengubah stok")

    if current_user.role.value == "manager" and current_user.outlet_id != outlet_id:
        raise HTTPException(status_code=403, detail="Anda hanya bisa mengubah stok outlet sendiri")

    result = await db.execute(
        select(Stock)
        .options(joinedload(Stock.product))
        .where(Stock.product_id == product_id, Stock.outlet_id == outlet_id)
    )
    stock = result.scalar_one_or_none()

    if not stock:
        raise HTTPException(status_code=404, detail="Stok tidak ditemukan")

    stock.quantity = data.quantity
    await db.flush()
    await db.refresh(stock)

    await invalidate_outlet_cache(outlet_id)

    return StockResponse(
        id=stock.id,
        product_id=stock.product_id,
        product_name=stock.product.name,
        product_sku=stock.product.sku,
        outlet_id=stock.outlet_id,
        quantity=stock.quantity,
    )
