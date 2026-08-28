import enum
from sqlalchemy import Column, Integer, String, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class UserRole(str, enum.Enum):
    admin = "admin"
    manager = "manager"
    kasir = "kasir"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.kasir)
    outlet_id = Column(Integer, ForeignKey("outlets.id"), nullable=True)  # admin has null

    outlet = relationship("Outlet", back_populates="users")
    transactions = relationship("Transaction", back_populates="cashier")
