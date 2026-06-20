from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models.models import Product
from app.schemas.schemas import InventoryResponse, StockAdjustment

router = APIRouter()


def get_stock_status(qty: int) -> str:
    if qty == 0:
        return "out_of_stock"
    elif qty <= 10:
        return "low_stock"
    return "in_stock"


@router.get("/", response_model=List[InventoryResponse])
def get_inventory(db: Session = Depends(get_db)):
    products = db.query(Product).all()
    return [
        InventoryResponse(
            product_id=p.id,
            product_name=p.name,
            sku=p.sku,
            stock_quantity=p.stock_quantity,
            status=get_stock_status(p.stock_quantity)
        )
        for p in products
    ]


@router.get("/low-stock", response_model=List[InventoryResponse])
def get_low_stock(threshold: int = 10, db: Session = Depends(get_db)):
    products = db.query(Product).filter(Product.stock_quantity <= threshold).all()
    return [
        InventoryResponse(
            product_id=p.id,
            product_name=p.name,
            sku=p.sku,
            stock_quantity=p.stock_quantity,
            status=get_stock_status(p.stock_quantity)
        )
        for p in products
    ]


@router.post("/adjust", response_model=InventoryResponse)
def adjust_stock(adjustment: StockAdjustment, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == adjustment.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    new_qty = product.stock_quantity + adjustment.quantity_change
    if new_qty < 0:
        raise HTTPException(
            status_code=400,
            detail=f"Adjustment would result in negative stock. Current: {product.stock_quantity}, Change: {adjustment.quantity_change}"
        )
    product.stock_quantity = new_qty
    db.commit()
    db.refresh(product)
    return InventoryResponse(
        product_id=product.id,
        product_name=product.name,
        sku=product.sku,
        stock_quantity=product.stock_quantity,
        status=get_stock_status(product.stock_quantity)
    )


@router.get("/summary")
def inventory_summary(db: Session = Depends(get_db)):
    products = db.query(Product).all()
    total = len(products)
    in_stock = sum(1 for p in products if p.stock_quantity > 10)
    low_stock = sum(1 for p in products if 0 < p.stock_quantity <= 10)
    out_of_stock = sum(1 for p in products if p.stock_quantity == 0)
    total_value = sum(p.price * p.stock_quantity for p in products)
    return {
        "total_products": total,
        "in_stock": in_stock,
        "low_stock": low_stock,
        "out_of_stock": out_of_stock,
        "total_inventory_value": round(total_value, 2)
    }
