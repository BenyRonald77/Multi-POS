from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.database import get_db
from app.models.user import User
from app.models.transaction import Transaction
from app.auth.dependencies import get_current_user
from app.schemas.transaction import TransactionCreate, TransactionResponse, TransactionItemResponse
from app.services.transaction_service import process_transaction

router = APIRouter(tags=["Transactions"])


@router.post("/transactions", response_model=TransactionResponse, status_code=201)
async def create_transaction(
    data: TransactionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a transaction (checkout). Kasir, Manager, Admin allowed."""
    # Kasir/Manager can only transact in their own outlet
    if current_user.role.value != "admin" and current_user.outlet_id != data.outlet_id:
        raise HTTPException(
            status_code=403,
            detail="Anda hanya bisa membuat transaksi di outlet sendiri",
        )

    transaction = await process_transaction(db, data, current_user)

    # Build response
    items_response = []
    for item in transaction.items:
        items_response.append(
            TransactionItemResponse(
                id=item.id,
                product_id=item.product_id,
                qty=item.qty,
                price_at_transaction=item.price_at_transaction,
                subtotal=item.qty * item.price_at_transaction,
            )
        )

    return TransactionResponse(
        id=transaction.id,
        outlet_id=transaction.outlet_id,
        cashier_id=transaction.cashier_id,
        cashier_name=current_user.name,
        total=transaction.total,
        payment_method=transaction.payment_method,
        created_at=transaction.created_at,
        items=items_response,
    )


@router.get("/transactions/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get transaction details (for receipt)."""
    result = await db.execute(
        select(Transaction)
        .options(
            joinedload(Transaction.items),
            joinedload(Transaction.cashier),
            joinedload(Transaction.outlet),
        )
        .where(Transaction.id == transaction_id)
    )
    transaction = result.unique().scalar_one_or_none()

    if not transaction:
        raise HTTPException(status_code=404, detail="Transaksi tidak ditemukan")

    # Access control
    if current_user.role.value != "admin" and current_user.outlet_id != transaction.outlet_id:
        raise HTTPException(status_code=403, detail="Akses ditolak")

    items_response = []
    for item in transaction.items:
        items_response.append(
            TransactionItemResponse(
                id=item.id,
                product_id=item.product_id,
                product_name=item.product.name if item.product else None,
                product_sku=item.product.sku if item.product else None,
                qty=item.qty,
                price_at_transaction=item.price_at_transaction,
                subtotal=item.qty * item.price_at_transaction,
            )
        )

    return TransactionResponse(
        id=transaction.id,
        outlet_id=transaction.outlet_id,
        outlet_name=transaction.outlet.name if transaction.outlet else None,
        cashier_id=transaction.cashier_id,
        cashier_name=transaction.cashier.name if transaction.cashier else None,
        total=transaction.total,
        payment_method=transaction.payment_method,
        created_at=transaction.created_at,
        items=items_response,
    )
