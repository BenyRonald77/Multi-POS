"""
Seed script — populates database with dummy data:
- 3 outlets (Jakarta, Bandung, Surabaya)
- 7 users (1 admin, 3 managers, 3 kasirs)
- 4 categories
- 15 products with stock per outlet
"""
import asyncio
from sqlalchemy import select
from app.database import engine, async_session_factory, Base
from app.models.outlet import Outlet
from app.models.user import User
from app.models.category import Category
from app.models.product import Product
from app.models.stock import Stock
from app.auth.security import hash_password


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as db:
        # Check if already seeded
        result = await db.execute(select(User).limit(1))
        if result.scalar_one_or_none():
            print("Database already seeded. Skipping.")
            return

        # ─── Outlets ───────────────────────────────────────────
        outlets = [
            Outlet(name="Outlet Jakarta", address="Jl. Sudirman No. 1, Jakarta"),
            Outlet(name="Outlet Bandung", address="Jl. Braga No. 10, Bandung"),
            Outlet(name="Outlet Surabaya", address="Jl. Tunjungan No. 5, Surabaya"),
        ]
        db.add_all(outlets)
        await db.flush()
        print(f"✅ Created {len(outlets)} outlets")

        # ─── Users ─────────────────────────────────────────────
        pw = hash_password("password123")
        users = [
            # Admin (no outlet)
            User(name="Super Admin", email="admin@pos.com", password_hash=pw, role="admin", outlet_id=None),
            # Managers
            User(name="Manager Jakarta", email="manager.jkt@pos.com", password_hash=pw, role="manager", outlet_id=outlets[0].id),
            User(name="Manager Bandung", email="manager.bdg@pos.com", password_hash=pw, role="manager", outlet_id=outlets[1].id),
            User(name="Manager Surabaya", email="manager.sby@pos.com", password_hash=pw, role="manager", outlet_id=outlets[2].id),
            # Kasirs
            User(name="Kasir Jakarta", email="kasir.jkt@pos.com", password_hash=pw, role="kasir", outlet_id=outlets[0].id),
            User(name="Kasir Bandung", email="kasir.bdg@pos.com", password_hash=pw, role="kasir", outlet_id=outlets[1].id),
            User(name="Kasir Surabaya", email="kasir.sby@pos.com", password_hash=pw, role="kasir", outlet_id=outlets[2].id),
        ]
        db.add_all(users)
        await db.flush()
        print(f"✅ Created {len(users)} users")

        # ─── Categories ───────────────────────────────────────
        categories = [
            Category(name="Makanan"),
            Category(name="Minuman"),
            Category(name="Snack"),
            Category(name="Lainnya"),
        ]
        db.add_all(categories)
        await db.flush()
        print(f"✅ Created {len(categories)} categories")

        # ─── Products ─────────────────────────────────────────
        products = [
            # Makanan
            Product(sku="MKN-001", name="Nasi Goreng", category_id=categories[0].id, price=25000),
            Product(sku="MKN-002", name="Mie Goreng", category_id=categories[0].id, price=22000),
            Product(sku="MKN-003", name="Ayam Goreng", category_id=categories[0].id, price=18000),
            Product(sku="MKN-004", name="Sate Ayam (10 tusuk)", category_id=categories[0].id, price=30000),
            Product(sku="MKN-005", name="Bakso Mangkok", category_id=categories[0].id, price=20000),
            # Minuman
            Product(sku="MNM-001", name="Es Teh Manis", category_id=categories[1].id, price=5000),
            Product(sku="MNM-002", name="Es Jeruk", category_id=categories[1].id, price=7000),
            Product(sku="MNM-003", name="Kopi Susu", category_id=categories[1].id, price=15000),
            Product(sku="MNM-004", name="Air Mineral", category_id=categories[1].id, price=4000),
            Product(sku="MNM-005", name="Jus Alpukat", category_id=categories[1].id, price=12000),
            # Snack
            Product(sku="SNK-001", name="Kentang Goreng", category_id=categories[2].id, price=15000),
            Product(sku="SNK-002", name="Pisang Goreng", category_id=categories[2].id, price=10000),
            Product(sku="SNK-003", name="Roti Bakar", category_id=categories[2].id, price=12000),
            Product(sku="SNK-004", name="Dimsum (5 pcs)", category_id=categories[2].id, price=18000),
            Product(sku="SNK-005", name="Cireng (6 pcs)", category_id=categories[2].id, price=8000),
        ]
        db.add_all(products)
        await db.flush()
        print(f"✅ Created {len(products)} products")

        # ─── Stocks (per outlet) ──────────────────────────────
        import random
        stocks = []
        for outlet in outlets:
            for product in products:
                stocks.append(
                    Stock(
                        product_id=product.id,
                        outlet_id=outlet.id,
                        quantity=random.randint(20, 100),
                    )
                )
        db.add_all(stocks)
        await db.flush()
        print(f"✅ Created {len(stocks)} stock entries")

        await db.commit()
        print("\n🎉 Seed data berhasil di-insert!")
        print("\n📋 Akun Login:")
        print("─" * 50)
        print("Admin   : admin@pos.com / password123")
        print("Manager : manager.jkt@pos.com / password123")
        print("Kasir   : kasir.jkt@pos.com / password123")
        print("─" * 50)


if __name__ == "__main__":
    asyncio.run(seed())
