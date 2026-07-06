import datetime
from typing import List, Optional, Dict
from pydantic import BaseModel, EmailStr, Field, ConfigDict

# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr
    income: float = 0.0
    risk_profile: str = "moderate"
    financial_goals: str = ""
    currency: str = "INR"
    monthly_budget: float = 0.0

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    income: Optional[float] = None
    risk_profile: Optional[str] = None
    financial_goals: Optional[str] = None
    currency: Optional[str] = None
    monthly_budget: Optional[float] = None
    profile_pic: Optional[str] = None

class UserOut(UserBase):
    id: int
    profile_pic: Optional[str] = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[int] = None

# Expense schemas
class ExpenseBase(BaseModel):
    amount: float
    category: str
    description: Optional[str] = None
    date: datetime.date
    is_recurring: bool = False
    recurrence_period: str = "none"

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = None
    category: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime.date] = None
    is_recurring: Optional[bool] = None
    recurrence_period: Optional[str] = None

class ExpenseResponse(ExpenseBase):
    id: int
    user_id: int
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# Income schemas
class IncomeBase(BaseModel):
    amount: float
    source: str
    description: Optional[str] = None
    date: datetime.date

class IncomeCreate(IncomeBase):
    pass

class IncomeUpdate(BaseModel):
    amount: Optional[float] = None
    source: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime.date] = None

class IncomeResponse(IncomeBase):
    id: int
    user_id: int
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# Group schemas
class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None

class GroupCreate(GroupBase):
    member_emails: Optional[List[EmailStr]] = []

class GroupResponse(GroupBase):
    id: int
    created_by: Optional[int]
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class GroupMemberInvite(BaseModel):
    email: EmailStr

# Group Expense Splitting schemas
class SplitRequest(BaseModel):
    user_id: int
    amount_owed: float

class GroupExpenseCreate(BaseModel):
    amount: float
    description: str
    date: datetime.date
    split_type: str = "equal"  # equal, exact_amount, percentage
    splits: List[SplitRequest]

class SplitResponse(BaseModel):
    user_id: int
    username: str
    amount_owed: float

    model_config = ConfigDict(from_attributes=True)

class GroupExpenseResponse(BaseModel):
    id: int
    group_id: int
    paid_by_id: int
    amount: float
    description: Optional[str]
    date: datetime.date
    split_type: str
    splits: List[SplitResponse]
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class GroupDetailResponse(GroupResponse):
    members: List[UserOut]
    expenses: List[GroupExpenseResponse] = []

    model_config = ConfigDict(from_attributes=True)

# Settlement schemas
class SettlementCreate(BaseModel):
    to_user_id: int
    amount: float
    date: datetime.date

class SettlementResponse(BaseModel):
    id: int
    group_id: int
    from_user_id: int
    to_user_id: int
    amount: float
    date: datetime.date
    is_settled: bool

    model_config = ConfigDict(from_attributes=True)

# Simplified Debts
class SimplifiedDebt(BaseModel):
    from_user_id: int
    from_username: str
    to_user_id: int
    to_username: str
    amount: float

# Savings Goal schemas
class SavingsGoalBase(BaseModel):
    name: str
    target_amount: float
    current_amount: float = 0.0
    target_date: datetime.date

class SavingsGoalCreate(SavingsGoalBase):
    pass

class SavingsGoalContribution(BaseModel):
    amount: float

class SavingsGoalResponse(SavingsGoalBase):
    id: int
    user_id: int
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# Subscription schemas
class SubscriptionBase(BaseModel):
    name: str
    amount: float
    billing_cycle: str = "monthly"
    next_billing_date: datetime.date
    category: Optional[str] = None
    active: bool = True

class SubscriptionCreate(SubscriptionBase):
    pass

class SubscriptionResponse(SubscriptionBase):
    id: int
    user_id: int

    model_config = ConfigDict(from_attributes=True)

# Notification schemas
class NotificationResponse(BaseModel):
    id: int
    message: str
    is_read: bool
    type: str
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

# AI schemas
class ChatMessage(BaseModel):
    role: str  # user, assistant
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []

class ChatResponse(BaseModel):
    response: str

class VoiceEntryResponse(BaseModel):
    success: bool
    amount: Optional[float] = None
    category: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None
    message: str

class OCRResponse(BaseModel):
    success: bool
    merchant: Optional[str] = None
    amount: Optional[float] = None
    date: Optional[str] = None
    category: Optional[str] = None
    tax: Optional[float] = None
    items: Optional[List[Dict[str, str]]] = []
    message: str

class AIInsight(BaseModel):
    type: str  # alert, recommendation, tip, challenge
    text: str

class AIInsightsResponse(BaseModel):
    health_score: int
    discipline_score: int
    insights: List[AIInsight]
    monthly_forecast: float

class InvestmentRecommendation(BaseModel):
    category: str
    title: str
    allocation_percentage: int
    explanation: str
    suggestions: List[str]

class AIInvestmentResponse(BaseModel):
    risk_profile: str
    recommendations: List[InvestmentRecommendation]
    readiness_score: int
