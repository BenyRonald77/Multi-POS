from pydantic import BaseModel
from typing import Optional


class OutletCreate(BaseModel):
    name: str
    address: Optional[str] = None


class OutletResponse(BaseModel):
    id: int
    name: str
    address: Optional[str] = None

    class Config:
        from_attributes = True


class CategoryCreate(BaseModel):
    name: str


class CategoryResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class ProductCreate(BaseModel):
    sku: str
    name: str
    category_id: Optional[int] = None
    price: float


class ProductUpdate(BaseModel):
    sku: Optional[str] = None
    name: Optional[str] = None
    category_id: Optional[int] = None
    price: Optional[float] = None


class ProductResponse(BaseModel):
    id: int
    sku: str
    name: str
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    price: float

    class Config:
        from_attributes = True


class StockResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    product_sku: str
    outlet_id: int
    quantity: int

    class Config:
        from_attributes = True


class StockUpdate(BaseModel):
    quantity: int
