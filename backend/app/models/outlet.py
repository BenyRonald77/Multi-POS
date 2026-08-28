from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base


class Outlet(Base):
    __tablename__ = "outlets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    address = Column(String(255), nullable=True)

    users = relationship("User", back_populates="outlet")
    stocks = relationship("Stock", back_populates="outlet")
    transactions = relationship("Transaction", back_populates="outlet")
