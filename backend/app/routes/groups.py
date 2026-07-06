import datetime
from typing import List, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app import models, schemas, auth

router = APIRouter(prefix="/api/groups", tags=["Group Expenses & Splitting"])

@router.post("/", response_model=schemas.GroupResponse)
def create_group(
    group_in: schemas.GroupCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = models.Group(
        name=group_in.name,
        description=group_in.description,
        created_by=current_user.id
    )
    db.add(db_group)
    db.commit()
    db.refresh(db_group)
    
    # Add creator as member
    db_group.members.append(current_user)
    
    # Invite other members by email
    for email in group_in.member_emails:
        user = db.query(models.User).filter(models.User.email == email).first()
        if user and user.id != current_user.id:
            db_group.members.append(user)
            
    db.commit()
    db.refresh(db_group)
    return db_group

@router.get("/", response_model=List[schemas.GroupResponse])
def get_user_groups(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch all groups that current user is a member of
    return current_user.groups

@router.get("/{group_id}", response_model=schemas.GroupDetailResponse)
def get_group_details(
    group_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    # Check if current user is member
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized to access this group")
        
    return db_group

@router.post("/{group_id}/invite", response_model=schemas.GroupDetailResponse)
def invite_to_group(
    group_id: int,
    invite_in: schemas.GroupMemberInvite,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized to manage this group")
        
    invitee = db.query(models.User).filter(models.User.email == invite_in.email).first()
    if not invitee:
        raise HTTPException(status_code=404, detail="User with this email not found")
        
    if invitee in db_group.members:
        raise HTTPException(status_code=400, detail="User is already a member of this group")
        
    db_group.members.append(invitee)
    db.commit()
    db.refresh(db_group)
    
    # Notify user
    notification = models.Notification(
        user_id=invitee.id,
        message=f"You have been added to the group: '{db_group.name}' by {current_user.username}.",
        type="group_split"
    )
    db.add(notification)
    db.commit()
    
    return db_group

@router.post("/{group_id}/expenses", response_model=schemas.GroupExpenseResponse)
def add_group_expense(
    group_id: int,
    expense_in: schemas.GroupExpenseCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized to add expenses to this group")
        
    # Verify split amounts match total amount
    total_split = sum(s.amount_owed for s in expense_in.splits)
    if abs(total_split - expense_in.amount) > 0.05:
         raise HTTPException(
             status_code=400,
             detail=f"Sum of splits ({total_split:.2f}) does not match expense amount ({expense_in.amount:.2f})"
         )
         
    # Check if payer is in the group
    payer_id = current_user.id # Default paid by current user for now, or let them specify (we default to current user)
    
    db_expense = models.GroupExpense(
        group_id=group_id,
        paid_by_id=payer_id,
        amount=expense_in.amount,
        description=expense_in.description,
        date=expense_in.date,
        split_type=expense_in.split_type
    )
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    
    # Save splits
    for split in expense_in.splits:
        # Verify user is in group
        user = db.query(models.User).filter(models.User.id == split.user_id).first()
        if not user or user not in db_group.members:
            db.delete(db_expense)
            db.commit()
            raise HTTPException(status_code=400, detail=f"User ID {split.user_id} is not a member of this group")
            
        db_split = models.GroupExpenseSplit(
            group_expense_id=db_expense.id,
            user_id=split.user_id,
            amount_owed=split.amount_owed
        )
        db.add(db_split)
        
        # Notify other users
        if user.id != current_user.id:
            notification = models.Notification(
                user_id=user.id,
                message=f"New shared expense in '{db_group.name}': {current_user.username} paid for '{expense_in.description}'. You owe: {user.currency} {split.amount_owed:.2f}.",
                type="group_split"
            )
            db.add(notification)
            
    db.commit()
    db.refresh(db_expense)
    return db_expense

@router.get("/{group_id}/balances")
def get_group_balances(
    group_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    # Calculate balance ledger
    balances = {}
    for member in db_group.members:
        balances[member.id] = {
            "user_id": member.id,
            "username": member.username,
            "paid": 0.0,
            "owed": 0.0,
            "settlements_sent": 0.0,
            "settlements_received": 0.0,
            "net_balance": 0.0
        }
        
    # Sum paid and owed from group expenses
    for expense in db_group.expenses:
        # Payer
        if expense.paid_by_id in balances:
            balances[expense.paid_by_id]["paid"] += expense.amount
            
        # Splits
        for split in expense.splits:
            if split.user_id in balances:
                balances[split.user_id]["owed"] += split.amount_owed
                
    # Sum settlements
    settlements = db.query(models.Settlement).filter(
        models.Settlement.group_id == group_id,
        models.Settlement.is_settled == True
    ).all()
    
    for s in settlements:
        if s.from_user_id in balances:
            balances[s.from_user_id]["settlements_sent"] += s.amount
        if s.to_user_id in balances:
            balances[s.to_user_id]["settlements_received"] += s.amount
            
    # Compute final net balance: paid - owed + received - sent
    for uid in balances:
        b = balances[uid]
        b["net_balance"] = b["paid"] - b["owed"] + b["settlements_received"] - b["settlements_sent"]
        
    return list(balances.values())

@router.get("/{group_id}/settlements", response_model=List[schemas.SimplifiedDebt])
def get_simplified_settlements(
    group_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    # Get all members balances first
    balances_data = get_group_balances(group_id=group_id, current_user=current_user, db=db)
    
    debtors = []
    creditors = []
    
    for b in balances_data:
        val = b["net_balance"]
        if val < -0.01:
            debtors.append({"user_id": b["user_id"], "username": b["username"], "balance": val})
        elif val > 0.01:
            creditors.append({"user_id": b["user_id"], "username": b["username"], "balance": val})
            
    simplified_debts = []
    
    # Greedy Cash Flow Minimization Algorithm
    # Loop and greedily pair the largest debtor and creditor
    while debtors and creditors:
        # Sort so we always pop/use the largest absolute balances
        debtors.sort(key=lambda x: x["balance"]) # smallest value is most negative
        creditors.sort(key=lambda x: x["balance"], reverse=True) # largest value
        
        debtor = debtors[0]
        creditor = creditors[0]
        
        debtor_amount = -debtor["balance"]
        creditor_amount = creditor["balance"]
        
        settlement_amt = min(debtor_amount, creditor_amount)
        
        if settlement_amt > 0.01:
            simplified_debts.append(
                schemas.SimplifiedDebt(
                    from_user_id=debtor["user_id"],
                    from_username=debtor["username"],
                    to_user_id=creditor["user_id"],
                    to_username=creditor["username"],
                    amount=round(settlement_amt, 2)
                )
            )
            
        # Update values
        debtor["balance"] += settlement_amt
        creditor["balance"] -= settlement_amt
        
        # Remove if balance settled
        if abs(debtor["balance"]) < 0.01:
            debtors.pop(0)
        if abs(creditor["balance"]) < 0.01:
            creditors.pop(0)
            
    return simplified_debts

@router.post("/{group_id}/settle", response_model=schemas.SettlementResponse)
def record_settlement(
    group_id: int,
    settle_in: schemas.SettlementCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    to_user = db.query(models.User).filter(models.User.id == settle_in.to_user_id).first()
    if not to_user or to_user not in db_group.members:
        raise HTTPException(status_code=400, detail="Recipient user is not in group")
        
    db_settlement = models.Settlement(
        group_id=group_id,
        from_user_id=current_user.id,
        to_user_id=settle_in.to_user_id,
        amount=settle_in.amount,
        date=settle_in.date,
        is_settled=True
    )
    db.add(db_settlement)
    db.commit()
    db.refresh(db_settlement)
    
    # Notify recipient
    notification = models.Notification(
        user_id=to_user.id,
        message=f"{current_user.username} settled a debt of {to_user.currency} {settle_in.amount:.2f} with you in group '{db_group.name}'.",
        type="group_split"
    )
    db.add(notification)
    db.commit()
    
    return db_settlement

# Group Analytics Dashboard
@router.get("/{group_id}/analytics")
def get_group_analytics(
    group_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    db_group = db.query(models.Group).filter(models.Group.id == group_id).first()
    if not db_group:
        raise HTTPException(status_code=404, detail="Group not found")
        
    if current_user not in db_group.members:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    # Total spent
    total_spent = sum(exp.amount for exp in db_group.expenses)
    
    # Spending by category
    category_totals = {}
    for exp in db_group.expenses:
        # Category detection for group expenses, let's group them
        # Let's say we have categories or default them
        cat = "Food"  # Default fallback if not found
        # Or parse description for group expenses
        if exp.description:
            from backend.app.routes.expenses import auto_detect_category
            cat = auto_detect_category(exp.description)
            
        category_totals[cat] = category_totals.get(cat, 0.0) + exp.amount
        
    # Payer split
    payer_totals = {}
    for exp in db_group.expenses:
        payer = exp.payer.username
        payer_totals[payer] = payer_totals.get(payer, 0.0) + exp.amount
        
    return {
        "group_name": db_group.name,
        "total_spent": float(total_spent),
        "category_breakdown": category_totals,
        "payer_breakdown": payer_totals,
        "member_count": len(db_group.members)
    }
