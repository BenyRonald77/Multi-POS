from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from fastapi import HTTPException, status

from app.models.transaction import Transaction, TransactionItem
from app.models.stock import Stock
from app.models.product import Product
from app.models.user import User
from app.schemas.transaction import TransactionCreate
from app.services.cache import invalidate_outlet_cache


async def process_transaction(
    db: AsyncSession,
    data: TransactionCreate,
    cashier: User,
) -> Transaction:
    """
    Process a checkout transaction within a DB transaction.
    - Validates stock availability for all items
    - Deducts stock atomically
    - Creates transaction record
    - Invalidates Redis cache for the outlet
    - Rolls back everything if any item has insufficient stock
    """
    # 1. Validate all items and calculate total
    total = 0.0
    items_to_create = []

    for item in data.items:
        # Get product
        product_result = await db.execute(
            select(Product).where(Product.id == item.product_id)
        )
        product = product_result.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Produk dengan ID {item.product_id} tidak ditemukan",
            )

        # Check stock with row-level lock (SELECT FOR UPDATE)
        stock_result = await db.execute(
            select(Stock)
            .where(Stock.product_id == item.product_id, Stock.outlet_id == data.outlet_id)
            .with_for_update()
        )
        stock = stock_result.scalar_one_or_none()

        if not stock or stock.quantity < item.qty:
            available = stock.quantity if stock else 0
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Stok tidak cukup untuk '{product.name}'. Tersedia: {available}, diminta: {item.qty}",
            )

        # Deduct stock
        stock.quantity -= item.qty

        subtotal = product.price * item.qty
        total += subtotal

        items_to_create.append(
            TransactionItem(
                product_id=item.product_id,
                qty=item.qty,
                price_at_transaction=product.price,
            )
        )

    # 2. Create transaction
    transaction = Transaction(
        outlet_id=data.outlet_id,
        cashier_id=cashier.id,
        total=total,
        payment_method=data.payment_method,
        items=items_to_create,
    )
    db.add(transaction)
    await db.flush()

    # 3. Invalidate cache for the outlet
    await invalidate_outlet_cache(data.outlet_id)

    return transaction
