"""Seed the database with sample data."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal, engine, Base
from app.models.models import Product, Customer

Base.metadata.create_all(bind=engine)

def seed():
    db = SessionLocal()
    try:
        if db.query(Product).count() > 0:
            print("Database already seeded.")
            return

        products = [
            Product(name="Wireless Keyboard", sku="ELEC-KB-001", description="Compact wireless keyboard", price=49.99, stock_quantity=150, category="Electronics"),
            Product(name="USB-C Hub", sku="ELEC-HUB-002", description="7-in-1 USB-C hub", price=39.99, stock_quantity=200, category="Electronics"),
            Product(name="Desk Lamp", sku="FURN-LMP-003", description="LED desk lamp with USB port", price=29.99, stock_quantity=80, category="Furniture"),
            Product(name="Notebook (A5)", sku="STAT-NB-004", description="Premium lined notebook", price=12.99, stock_quantity=500, category="Stationery"),
            Product(name="Mechanical Pencil", sku="STAT-MP-005", description="0.5mm mechanical pencil", price=8.99, stock_quantity=300, category="Stationery"),
            Product(name="Monitor Stand", sku="FURN-MS-006", description="Adjustable monitor stand", price=59.99, stock_quantity=5, category="Furniture"),
            Product(name="Webcam HD", sku="ELEC-WC-007", description="1080p HD webcam", price=79.99, stock_quantity=0, category="Electronics"),
            Product(name="Blue Light Glasses", sku="ACCS-BLG-008", description="Blue light blocking glasses", price=24.99, stock_quantity=8, category="Accessories"),
        ]
        db.add_all(products)

        customers = [
            Customer(first_name="Alice", last_name="Johnson", email="alice.johnson@example.com", phone="+1-555-0101", address="123 Main St, New York, NY 10001"),
            Customer(first_name="Bob", last_name="Smith", email="bob.smith@example.com", phone="+1-555-0102", address="456 Oak Ave, Los Angeles, CA 90001"),
            Customer(first_name="Carol", last_name="Williams", email="carol.w@example.com", phone="+1-555-0103", address="789 Pine Rd, Chicago, IL 60601"),
            Customer(first_name="David", last_name="Brown", email="david.b@example.com", phone="+1-555-0104", address="321 Elm St, Houston, TX 77001"),
        ]
        db.add_all(customers)
        db.commit()
        print("✓ Database seeded successfully.")
    except Exception as e:
        print(f"Error seeding: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed()
