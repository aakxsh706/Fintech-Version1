import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.database import get_db
from backend.app import models, schemas, auth

router = APIRouter(prefix="/api/finance", tags=["Expenses & Income"])

# Helper to automatically detect expense category from description
def auto_detect_category(description: str) -> str:
    if not description:
        return "Other"
    
    desc_lower = description.lower()
    
    travel_keywords = ["uber", "cab", "ola", "train", "flight", "metro", "bus", "petrol", "diesel", "fuel", "rapido", "transport", "auto"]
    food_keywords = ["dinner", "lunch", "breakfast", "swiggy", "zomato", "restaurant", "cafe", "pizza", "burger", "food", "grocery", "groceries", "starbucks", "mcdonald", "maggi", "chai", "tea"]
    ent_keywords = ["netflix", "spotify", "movie", "cinema", "club", "concert", "game", "gaming", "steam", "pub", "bar", "liquor", "beer", "show"]
    bills_keywords = ["electricity", "rent", "water", "wifi", "internet", "phone", "recharge", "gas", "bill", "subscription", "landlord"]
    edu_keywords = ["course", "udemy", "book", "college", "tuition", "school", "exam", "stationary", "coursera", "fees"]
    health_keywords = ["medicine", "doctor", "hospital", "pharmacy", "gym", "workout", "fitness", "health", "insurance", "dentist"]
    shop_keywords = ["amazon", "myntra", "clothes", "shoes", "mall", "shopping", "gift", "flipkart", "nike", "zara", "ajio"]
    
    if any(k in desc_lower for k in travel_keywords):
        return "Travel"
    if any(k in desc_lower for k in food_keywords):
        return "Food"
    if any(k in desc_lower for k in ent_keywords):
        return "Entertainment"
    if any(k in desc_lower for k in bills_keywords):
        return "Bills"
    if any(k in desc_lower for k in edu_keywords):
        return "Education"
    if any(k in desc_lower for k in health_keywords):
        return "Health"
    if any(k in desc_lower for k in shop_keywords):
        return "Shopping"
        
    return "Other"

@router.get("/expenses", response_model=List[schemas.ExpenseResponse])
def get_expenses(
    category: Optional[str] = None,
    start_date: Optional[datetime.date] = None,
    end_date: Optional[datetime.date] = None,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Expense).filter(models.Expense.user_id == current_user.id)
    
    if category:
        query = query.filter(models.Expense.category == category)
    if start_date:
        query = query.filter(models.Expense.date >= start_date)
    if end_date:
        query = query.filter(models.Expense.date <= end_date)
        
    return query.order_by(models.Expense.date.desc(), models.Expense.id.desc()).all()

@router.post("/expenses", response_model=schemas.ExpenseResponse)
def create_expense(
    expense_in: schemas.ExpenseCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Auto-detect category if it's set to "Other" or empty, and a description is present
    category = expense_in.category
    if (not category or category == "Other") and expense_in.description:
        category = auto_detect_category(expense_in.description)
        
    db_expense = models.Expense(
        user_id=current_user.id,
        amount=expense_in.amount,
        category=category,
        description=expense_in.description,
        date=expense_in.date,
        is_recurring=expense_in.is_recurring,
        recurrence_period=expense_in.recurrence_period
    )
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    
    # Check if this expense exceeds the user's budget
    # Get total expenses for the current month
    today = datetime.date.today()
    start_of_month = today.replace(day=1)
    
    total_spent = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month,
        models.Expense.date <= today
    ).scalar() or 0.0
    
    if current_user.monthly_budget > 0 and total_spent > current_user.monthly_budget:
        # Create a notification
        notification = models.Notification(
            user_id=current_user.id,
            message=f"Alert: You have exceeded your monthly budget of {current_user.currency} {current_user.monthly_budget:.2f}. Total spent: {current_user.currency} {total_spent:.2f}.",
            type="budget_alert"
        )
        db.add(notification)
        db.commit()
        
    return db_expense

@router.put("/expenses/{expense_id}", response_model=schemas.ExpenseResponse)
def update_expense(
    expense_id: int,
    expense_update: schemas.ExpenseUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_expense = db.query(models.Expense).filter(
        models.Expense.id == expense_id,
        models.Expense.user_id == current_user.id
    ).first()
    
    if not db_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    update_data = expense_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_expense, field, value)
        
    db.commit()
    db.refresh(db_expense)
    return db_expense

@router.delete("/expenses/{expense_id}")
def delete_expense(
    expense_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_expense = db.query(models.Expense).filter(
        models.Expense.id == expense_id,
        models.Expense.user_id == current_user.id
    ).first()
    
    if not db_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    db.delete(db_expense)
    db.commit()
    return {"message": "Expense deleted successfully"}

# Income Routes
@router.get("/income", response_model=List[schemas.IncomeResponse])
def get_income(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Income).filter(
        models.Income.user_id == current_user.id
    ).order_by(models.Income.date.desc(), models.Income.id.desc()).all()

@router.post("/income", response_model=schemas.IncomeResponse)
def create_income(
    income_in: schemas.IncomeCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_income = models.Income(
        user_id=current_user.id,
        amount=income_in.amount,
        source=income_in.source,
        description=income_in.description,
        date=income_in.date
    )
    db.add(db_income)
    db.commit()
    db.refresh(db_income)
    return db_income

@router.put("/income/{income_id}", response_model=schemas.IncomeResponse)
def update_income(
    income_id: int,
    income_update: schemas.IncomeUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_income = db.query(models.Income).filter(
        models.Income.id == income_id,
        models.Income.user_id == current_user.id
    ).first()
    
    if not db_income:
        raise HTTPException(status_code=404, detail="Income log not found")
        
    update_data = income_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_income, field, value)
        
    db.commit()
    db.refresh(db_income)
    return db_income

@router.delete("/income/{income_id}")
def delete_income(
    income_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_income = db.query(models.Income).filter(
        models.Income.id == income_id,
        models.Income.user_id == current_user.id
    ).first()
    
    if not db_income:
        raise HTTPException(status_code=404, detail="Income log not found")
        
    db.delete(db_income)
    db.commit()
    return {"message": "Income log deleted successfully"}

# Summaries Route
@router.get("/summary")
def get_summary(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    today = datetime.date.today()
    start_of_month = today.replace(day=1)
    start_of_week = today - datetime.timedelta(days=today.weekday()) # Monday
    
    # Monthly calculations
    monthly_expense = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month,
        models.Expense.date <= today
    ).scalar() or 0.0
    
    monthly_income = db.query(func.sum(models.Income.amount)).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= start_of_month,
        models.Income.date <= today
    ).scalar() or 0.0

    # Weekly calculations
    weekly_expense = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_week,
        models.Expense.date <= today
    ).scalar() or 0.0

    # Monthly breakdown by category
    category_summary = db.query(
        models.Expense.category,
        func.sum(models.Expense.amount).label("total")
    ).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month,
        models.Expense.date <= today
    ).group_by(models.Expense.category).all()
    
    category_breakdown = {cat: float(tot) for cat, tot in category_summary}
    
    # History for graphs (last 6 months)
    six_months_ago = today - datetime.timedelta(days=180)
    monthly_trend_query = db.query(
        func.strftime("%Y-%m", models.Expense.date).label("month"),
        func.sum(models.Expense.amount).label("expense")
    ).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= six_months_ago
    ).group_by("month").all()
    
    income_trend_query = db.query(
        func.strftime("%Y-%m", models.Income.date).label("month"),
        func.sum(models.Income.amount).label("income")
    ).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= six_months_ago
    ).group_by("month").all()
    
    trends = {}
    for item in monthly_trend_query:
        trends[item.month] = {"month": item.month, "expense": float(item.expense), "income": 0.0}
    for item in income_trend_query:
        if item.month in trends:
            trends[item.month]["income"] = float(item.income)
        else:
            trends[item.month] = {"month": item.month, "expense": 0.0, "income": float(item.income)}
            
    trend_list = sorted(list(trends.values()), key=lambda x: x["month"])
    
    return {
        "monthly_expense": float(monthly_expense),
        "monthly_income": float(monthly_income),
        "weekly_expense": float(weekly_expense),
        "monthly_savings": float(max(0.0, monthly_income - monthly_expense)),
        "category_breakdown": category_breakdown,
        "monthly_trends": trend_list,
        "currency": current_user.currency,
        "monthly_budget": current_user.monthly_budget
    }
