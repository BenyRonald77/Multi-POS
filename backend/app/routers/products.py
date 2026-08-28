from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from typing import List, Optional

from app.database import get_db
from app.models.product import Product
from app.models.category import Category
from app.models.stock import Stock
from app.models.user import User
from app.auth.dependencies import get_current_user, require_role
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductResponse,
    CategoryCreate, CategoryResponse,
)
from app.services.cache import cache_get, cache_set, cache_invalidate

router = APIRouter(tags=["Products"])


# ─── Categories ────────────────────────────────────────────
@router.get("/categories", response_model=List[CategoryResponse])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Category).order_by(Category.name))
    return result.scalars().all()


@router.post("/categories", response_model=CategoryResponse, status_code=201)
async def create_category(
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "manager"])),
):
    category = Category(name=data.name)
    db.add(category)
    await db.flush()
    await db.refresh(category)
    return category


# ─── Products ──────────────────────────────────────────────
@router.get("/products", response_model=List[ProductResponse])
async def list_products(
    outlet_id: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List products. Non-admin users only see their own outlet's products."""
    # Determine effective outlet_id
    effective_outlet_id = outlet_id
    if current_user.role.value != "admin":
        effective_outlet_id = current_user.outlet_id

    # Try cache first
    cache_key = f"products:outlet:{effective_outlet_id}:search:{search or 'all'}"
    cached = await cache_get(cache_key)
    if cached:
        return cached

    # Build query
    query = select(Product).options(joinedload(Product.category))

    if search:
        query = query.where(
            (Product.name.ilike(f"%{search}%")) | (Product.sku.ilike(f"%{search}%"))
        )

    # If outlet_id specified, filter to products that have stock in that outlet
    if effective_outlet_id:
        query = query.join(Stock, Stock.product_id == Product.id).where(
            Stock.outlet_id == effective_outlet_id
        )

    query = query.order_by(Product.name)
    result = await db.execute(query)
    products = result.unique().scalars().all()

    response = [
        ProductResponse(
            id=p.id,
            sku=p.sku,
            name=p.name,
            category_id=p.category_id,
            category_name=p.category.name if p.category else None,
            price=p.price,
        )
        for p in products
    ]

    # Cache result
    await cache_set(cache_key, [r.model_dump() for r in response])
    return response


@router.post("/products", response_model=ProductResponse, status_code=201)
async def create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "manager"])),
):
    product = Product(
        sku=data.sku,
        name=data.name,
        category_id=data.category_id,
        price=data.price,
    )
    db.add(product)
    await db.flush()
    await db.refresh(product)

    # Invalidate cache
    await cache_invalidate("products:*")

    return ProductResponse(
        id=product.id,
        sku=product.sku,
        name=product.name,
        category_id=product.category_id,
        category_name=None,
        price=product.price,
    )


@router.put("/products/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "manager"])),
):
    result = await db.execute(
        select(Product).options(joinedload(Product.category)).where(Product.id == product_id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan")

    if data.sku is not None:
        product.sku = data.sku
    if data.name is not None:
        product.name = data.name
    if data.category_id is not None:
        product.category_id = data.category_id
    if data.price is not None:
        product.price = data.price

    await db.flush()
    await db.refresh(product)

    await cache_invalidate("products:*")

    return ProductResponse(
        id=product.id,
        sku=product.sku,
        name=product.name,
        category_id=product.category_id,
        category_name=product.category.name if product.category else None,
        price=product.price,
    )


@router.delete("/products/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "manager"])),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan")

    await db.delete(product)
    await cache_invalidate("products:*")
