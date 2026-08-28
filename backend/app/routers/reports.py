from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import date, datetime, timedelta
from typing import Optional, List

from app.database import get_db
from app.models.user import User
from app.models.transaction import Transaction, TransactionItem
from app.models.product import Product
from app.models.outlet import Outlet
from app.auth.dependencies import require_role
from app.schemas.transaction import DailyReportResponse, ConsolidatedReportResponse
from app.services.cache import cache_get, cache_set

router = APIRouter(prefix="/reports", tags=["Reports"])


async def _get_outlet_report(
    db: AsyncSession, outlet_id: int, outlet_name: str, report_date: date
) -> DailyReportResponse:
    """Generate daily report for a single outlet."""
    start_dt = datetime.combine(report_date, datetime.min.time())
    end_dt = start_dt + timedelta(days=1)

    # Total transactions & revenue
    stats_result = await db.execute(
        select(
            func.count(Transaction.id).label("total_transactions"),
            func.coalesce(func.sum(Transaction.total), 0).label("total_revenue"),
        ).where(
            Transaction.outlet_id == outlet_id,
            Transaction.created_at >= start_dt,
            Transaction.created_at < end_dt,
        )
    )
    stats = stats_result.one()

    # Top products
    top_result = await db.execute(
        select(
            Product.name,
            func.sum(TransactionItem.qty).label("total_qty"),
            func.sum(TransactionItem.qty * TransactionItem.price_at_transaction).label("total_sales"),
        )
        .join(TransactionItem, TransactionItem.product_id == Product.id)
        .join(Transaction, Transaction.id == TransactionItem.transaction_id)
        .where(
            Transaction.outlet_id == outlet_id,
            Transaction.created_at >= start_dt,
            Transaction.created_at < end_dt,
        )
        .group_by(Product.name)
        .order_by(func.sum(TransactionItem.qty).desc())
        .limit(5)
    )
    top_products = [
        {"name": row.name, "total_qty": row.total_qty, "total_sales": float(row.total_sales)}
        for row in top_result.all()
    ]

    return DailyReportResponse(
        outlet_id=outlet_id,
        outlet_name=outlet_name,
        date=report_date.isoformat(),
        total_transactions=stats.total_transactions,
        total_revenue=float(stats.total_revenue),
        top_products=top_products,
    )


@router.get("/daily", response_model=DailyReportResponse)
async def daily_report(
    outlet_id: int = Query(...),
    report_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "manager"])),
):
    """Daily report for a specific outlet. Admin or outlet's Manager."""
    if current_user.role.value == "manager" and current_user.outlet_id != outlet_id:
        raise HTTPException(status_code=403, detail="Anda hanya bisa melihat laporan outlet sendiri")

    rd = date.fromisoformat(report_date) if report_date else date.today()

    # Cache
    cache_key = f"report:daily:{outlet_id}:{rd.isoformat()}"
    cached = await cache_get(cache_key)
    if cached:
        return cached

    # Get outlet name
    outlet_result = await db.execute(select(Outlet).where(Outlet.id == outlet_id))
    outlet = outlet_result.scalar_one_or_none()
    if not outlet:
        raise HTTPException(status_code=404, detail="Outlet tidak ditemukan")

    report = await _get_outlet_report(db, outlet_id, outlet.name, rd)

    await cache_set(cache_key, report.model_dump(), ttl=30)
    return report


@router.get("/consolidated", response_model=ConsolidatedReportResponse)
async def consolidated_report(
    report_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin"])),
):
    """Consolidated report across all outlets. Admin only."""
    rd = date.fromisoformat(report_date) if report_date else date.today()

    cache_key = f"report:consolidated:{rd.isoformat()}"
    cached = await cache_get(cache_key)
    if cached:
        return cached

    # Get all outlets
    outlets_result = await db.execute(select(Outlet).order_by(Outlet.name))
    outlets = outlets_result.scalars().all()

    outlet_reports = []
    total_transactions = 0
    total_revenue = 0.0

    for outlet in outlets:
        report = await _get_outlet_report(db, outlet.id, outlet.name, rd)
        outlet_reports.append(report)
        total_transactions += report.total_transactions
        total_revenue += report.total_revenue

    response = ConsolidatedReportResponse(
        date=rd.isoformat(),
        total_transactions=total_transactions,
        total_revenue=total_revenue,
        outlets=outlet_reports,
    )

    await cache_set(cache_key, response.model_dump(), ttl=30)
    return response
