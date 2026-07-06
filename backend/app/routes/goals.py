import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app import models, schemas, auth

router = APIRouter(prefix="/api/goals", tags=["Goals & Subscriptions"])

# Goals CRUD
@router.get("/savings", response_model=List[schemas.SavingsGoalResponse])
def get_savings_goals(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.SavingsGoal).filter(
        models.SavingsGoal.user_id == current_user.id
    ).order_by(models.SavingsGoal.target_date.asc()).all()

@router.post("/savings", response_model=schemas.SavingsGoalResponse)
def create_savings_goal(
    goal_in: schemas.SavingsGoalCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_goal = models.SavingsGoal(
        user_id=current_user.id,
        name=goal_in.name,
        target_amount=goal_in.target_amount,
        current_amount=goal_in.current_amount,
        target_date=goal_in.target_date
    )
    db.add(db_goal)
    db.commit()
    db.refresh(db_goal)
    return db_goal

@router.put("/savings/{goal_id}/contribution", response_model=schemas.SavingsGoalResponse)
def add_contribution(
    goal_id: int,
    contrib: schemas.SavingsGoalContribution,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_goal = db.query(models.SavingsGoal).filter(
        models.SavingsGoal.id == goal_id,
        models.SavingsGoal.user_id == current_user.id
    ).first()
    
    if not db_goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")
        
    db_goal.current_amount += contrib.amount
    
    # Notify user if they achieved the goal
    if db_goal.current_amount >= db_goal.target_amount:
        notification = models.Notification(
            user_id=current_user.id,
            message=f"Congratulations! You've achieved your savings goal '{db_goal.name}' of {current_user.currency} {db_goal.target_amount:.2f}!",
            type="challenge"
        )
        db.add(notification)
        
    db.commit()
    db.refresh(db_goal)
    return db_goal

@router.delete("/savings/{goal_id}")
def delete_savings_goal(
    goal_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_goal = db.query(models.SavingsGoal).filter(
        models.SavingsGoal.id == goal_id,
        models.SavingsGoal.user_id == current_user.id
    ).first()
    
    if not db_goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")
        
    db.delete(db_goal)
    db.commit()
    return {"message": "Goal deleted"}

# Subscriptions CRUD
@router.get("/subscriptions", response_model=List[schemas.SubscriptionResponse])
def get_subscriptions(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Subscription).filter(
        models.Subscription.user_id == current_user.id
    ).all()

@router.post("/subscriptions", response_model=schemas.SubscriptionResponse)
def create_subscription(
    sub_in: schemas.SubscriptionCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_sub = models.Subscription(
        user_id=current_user.id,
        name=sub_in.name,
        amount=sub_in.amount,
        billing_cycle=sub_in.billing_cycle,
        next_billing_date=sub_in.next_billing_date,
        category=sub_in.category,
        active=sub_in.active
    )
    db.add(db_sub)
    db.commit()
    db.refresh(db_sub)
    return db_sub

@router.delete("/subscriptions/{sub_id}")
def delete_subscription(
    sub_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_sub = db.query(models.Subscription).filter(
        models.Subscription.id == sub_id,
        models.Subscription.user_id == current_user.id
    ).first()
    
    if not db_sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
        
    db.delete(db_sub)
    db.commit()
    return {"message": "Subscription removed"}

# Notifications Routes
@router.get("/notifications", response_model=List[schemas.NotificationResponse])
def get_notifications(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Notification).filter(
        models.Notification.user_id == current_user.id
    ).order_by(models.Notification.created_at.desc()).all()

@router.put("/notifications/{notif_id}/read", response_model=schemas.NotificationResponse)
def mark_notification_read(
    notif_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    notif = db.query(models.Notification).filter(
        models.Notification.id == notif_id,
        models.Notification.user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif
