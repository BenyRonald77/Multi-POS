from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class TransactionItemCreate(BaseModel):
    product_id: int
    qty: int


class TransactionCreate(BaseModel):
    outlet_id: int
    payment_method: str = "cash"
    items: List[TransactionItemCreate]


class TransactionItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: Optional[str] = None
    product_sku: Optional[str] = None
    qty: int
    price_at_transaction: float
    subtotal: float = 0.0

    class Config:
        from_attributes = True


class TransactionResponse(BaseModel):
    id: int
    outlet_id: int
    outlet_name: Optional[str] = None
    cashier_id: int
    cashier_name: Optional[str] = None
    total: float
    payment_method: str
    created_at: datetime
    items: List[TransactionItemResponse] = []

    class Config:
        from_attributes = True


class DailyReportResponse(BaseModel):
    outlet_id: int
    outlet_name: str
    date: str
    total_transactions: int
    total_revenue: float
    top_products: List[dict] = []


class ConsolidatedReportResponse(BaseModel):
    date: str
    total_transactions: int
    total_revenue: float
    outlets: List[DailyReportResponse] = []
