from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app import schemas, auth, ai
from backend.app.routes.expenses import get_summary

router = APIRouter(prefix="/api/ai", tags=["AI Core Services"])

@router.post("/chat", response_model=schemas.ChatResponse)
def chat_with_finpilot(
    chat_req: schemas.ChatRequest,
    current_user: auth.models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch user's current financial context to pass as prompts
    finance_context = get_summary(current_user=current_user, db=db)
    
    response_text = ai.get_ai_chat_response(
        message=chat_req.message,
        history=chat_req.history,
        finance_context=finance_context
    )
    return schemas.ChatResponse(response=response_text)

@router.get("/insights", response_model=schemas.AIInsightsResponse)
def get_insights(
    current_user: auth.models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Get user summary data
    finance_context = get_summary(current_user=current_user, db=db)
    
    # Generate insights
    return ai.get_ai_insights_data(finance_context=finance_context)

@router.get("/investments", response_model=schemas.AIInvestmentResponse)
def get_investments(
    current_user: auth.models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Calculate current savings
    finance_context = get_summary(current_user=current_user, db=db)
    monthly_savings = finance_context.get("monthly_savings", 0.0)
    
    return ai.get_ai_investments_data(
        income=current_user.income,
        savings=monthly_savings,
        risk_profile=current_user.risk_profile,
        goals=current_user.financial_goals
    )

@router.post("/scan-receipt", response_model=schemas.OCRResponse)
def scan_receipt(
    file: UploadFile = File(...),
    current_user: auth.models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        file_bytes = file.file.read()
        return ai.scan_receipt_ocr(file_bytes=file_bytes, file_name=file.filename)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to scan receipt image: {str(e)}"
        )

@router.post("/voice-entry", response_model=schemas.VoiceEntryResponse)
def voice_entry(
    payload: schemas.ChatRequest, # Reusing ChatRequest for simple message string input
    current_user: auth.models.User = Depends(auth.get_current_user)
):
    return ai.parse_voice_entry(text=payload.message)
