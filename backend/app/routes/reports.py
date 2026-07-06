from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app import auth, ai, pdf_generator
from backend.app.routes.expenses import get_summary
from backend.app.routes.ai import get_insights, get_investments

router = APIRouter(prefix="/api/reports", tags=["Report Generation"])

@router.get("/download")
def download_pdf_report(
    current_user: auth.models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # 1. Fetch financial data context
        finance_context = get_summary(current_user=current_user, db=db)
        
        # 2. Generate insights
        insights = ai.get_ai_insights_data(finance_context=finance_context)
        
        # 3. Generate investments
        monthly_savings = finance_context.get("monthly_savings", 0.0)
        investments = ai.get_ai_investments_data(
            income=current_user.income,
            savings=monthly_savings,
            risk_profile=current_user.risk_profile,
            goals=current_user.financial_goals
        )
        
        # 4. Compile PDF
        pdf_buffer = pdf_generator.generate_pdf_report(
            user=current_user,
            finance_context=finance_context,
            insights=insights,
            investments=investments
        )
        
        # 5. Stream download
        filename = f"finpilot_report_{datetime_str()}.pdf"
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {str(e)}")

def datetime_str() -> str:
    import datetime
    return datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
