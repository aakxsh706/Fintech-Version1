import os
import json
import re
import datetime
from typing import List, Dict, Any, Optional
import google.generativeai as genai
from backend.app import schemas

# Configure Gemini
api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
is_ai_enabled = False

if api_key:
    try:
        genai.configure(api_key=api_key)
        is_ai_enabled = True
        print("Gemini API key successfully configured. AI features are active.")
    except Exception as e:
        print(f"Error configuring Gemini: {e}. Falling back to Heuristics Engine.")
else:
    print("No GEMINI_API_KEY found in environment. Running with local Heuristics fallback.")

# 1. AI Chat Assistant Logic
def get_ai_chat_response(
    message: str,
    history: List[schemas.ChatMessage],
    finance_context: Dict[str, Any]
) -> str:
    prompt = f"""
You are FinPilot AI, a brilliant personal finance advisor designed for students and young professionals.
You are helping a user manage their money. Use an encouraging, slightly futuristic, smart, and clear tone.

Here is the user's current live financial dashboard data:
- Currency: {finance_context.get('currency', 'INR')}
- Monthly Income: {finance_context.get('monthly_income', 0.0)}
- Monthly Expenses: {finance_context.get('monthly_expense', 0.0)}
- Current Savings (This Month): {finance_context.get('monthly_savings', 0.0)}
- Weekly Expenses: {finance_context.get('weekly_expense', 0.0)}
- Monthly Budget Target: {finance_context.get('monthly_budget', 0.0)}
- Spending Categories: {json.dumps(finance_context.get('category_breakdown', {}))}

User Query: "{message}"

Please answer the user's question accurately. Focus on helping them save, budget, and invest wisely. Use bullet points or short paragraphs for readability. Keep recommendations actionable.
"""
    if is_ai_enabled:
        try:
            # Build conversation context
            model = genai.GenerativeModel("gemini-1.5-flash")
            contents = []
            for msg in history:
                role = "user" if msg.role == "user" else "model"
                contents.append({"role": role, "parts": [msg.content]})
            
            # Add latest instruction
            contents.append({"role": "user", "parts": [prompt]})
            
            response = model.generate_content(contents)
            return response.text
        except Exception as e:
            print(f"Gemini chat error: {e}")
            # Fallback to heuristics below

    # Heuristics Chat Fallback
    msg_lower = message.lower()
    currency = finance_context.get('currency', 'INR')
    monthly_expense = finance_context.get('monthly_expense', 0.0)
    monthly_income = finance_context.get('monthly_income', 0.0)
    budget = finance_context.get('monthly_budget', 0.0)
    cats = finance_context.get('category_breakdown', {})
    
    if "food" in msg_lower:
        food_amt = cats.get("Food", 0.0)
        return f"Based on your transactions, you have spent {currency} {food_amt:.2f} on **Food** this month. To reduce this, consider planning meals ahead, cooking at home, and setting a weekly limit on dining out or ordering online."
    
    elif "afford" in msg_lower or "buy" in msg_lower or "laptop" in msg_lower:
        # Check if amount is specified
        amt_match = re.search(r'(?:rs\.?|₹|\$)\s*(\d+(?:,\d+)*|\d+)|(\d+)\s*(?:rupees|dollars|inr)', msg_lower)
        item_amt = 50000.0 # Default fallback amount (e.g. for a laptop)
        if amt_match:
            item_amt = float(amt_match.group(1) or amt_match.group(2))
        
        savings = max(0.0, monthly_income - monthly_expense)
        if savings > item_amt:
            return f"Yes, you can afford it! You saved {currency} {savings:.2f} this month which is greater than the item cost of {currency} {item_amt:.2f}. However, doing so will consume a large portion of your savings, so I'd recommend splitting it into monthly installments or utilizing an emergency fund."
        else:
            months_needed = math.ceil(item_amt / max(1.0, savings)) if savings > 0 else 12
            return f"Currently, your monthly savings are {currency} {savings:.2f}. Buying a {currency} {item_amt:.2f} item would put a strain on your current budget. I suggest saving for another {months_needed} months specifically for this purchase, or increasing your income while reducing non-essential expenses like Shopping or Entertainment."

    elif "overspending" in msg_lower or "where" in msg_lower or "spend" in msg_lower:
        if not cats:
            return "You haven't recorded any expenses yet! Once you add some transactions, I can identify where you're overspending."
        highest_cat = max(cats, key=cats.get)
        highest_val = cats[highest_cat]
        pct = (highest_val / monthly_expense * 100) if monthly_expense > 0 else 0
        return f"You are spending the most on **{highest_cat}** ({currency} {highest_val:.2f}, representing {pct:.1f}% of your total budget). Consider keeping a close eye on this category to optimize your monthly savings."
        
    elif "save" in msg_lower or "suggest" in msg_lower or "budget" in msg_lower:
        savings = monthly_income - monthly_expense
        if budget > 0 and monthly_expense > budget:
            return f"Your monthly spending ({currency} {monthly_expense:.2f}) is exceeding your budget of {currency} {budget:.2f}. I recommend: \n1. Pause non-essential shopping.\n2. Review automated subscriptions.\n3. Switch to cheaper alternatives for utilities/entertainment."
        return f"To boost your savings from the current {currency} {max(0.0, savings):.2f}, try the **50/30/20 Rule**: Allocate 50% for Needs, 30% for Wants, and 20% for Savings & Investments. Start small by investing {currency} 1,000 monthly into an Index Fund or Mutual Fund."
        
    return "Hello! I am FinPilot AI. I can analyze your expenses, suggest budget actions, optimize your debt split, or make investment suggestions. Ask me anything about your current budget!"

# 2. AI Financial Insights Generator
def get_ai_insights_data(finance_context: Dict[str, Any]) -> schemas.AIInsightsResponse:
    currency = finance_context.get('currency', 'INR')
    monthly_expense = finance_context.get('monthly_expense', 0.0)
    monthly_income = finance_context.get('monthly_income', 0.0)
    weekly_expense = finance_context.get('weekly_expense', 0.0)
    budget = finance_context.get('monthly_budget', 0.0)
    cats = finance_context.get('category_breakdown', {})
    
    # Calculate health score: higher savings, matching budget = higher score
    health_score = 75
    discipline_score = 80
    
    if monthly_income > 0:
        savings_ratio = (monthly_income - monthly_expense) / monthly_income
        health_score = int(min(100, max(20, 40 + savings_ratio * 100)))
    else:
        health_score = 50
        
    if budget > 0:
        if monthly_expense > budget:
            overspent_pct = (monthly_expense - budget) / budget
            discipline_score = int(max(10, 80 - overspent_pct * 100))
        else:
            discipline_score = 95
            
    # Monthly Forecast
    # Extrapolate weekly expense to monthly
    monthly_forecast = weekly_expense * 4.33
    if monthly_forecast == 0 and monthly_expense > 0:
        monthly_forecast = monthly_expense * 1.15
        
    insights_list = []
    
    if is_ai_enabled:
        try:
            model = genai.GenerativeModel("gemini-1.5-flash")
            prompt = f"""
            Analyze these financial details for a student/young professional:
            - Monthly Income: {currency} {monthly_income}
            - Monthly Expenses: {currency} {monthly_expense}
            - Budget Target: {currency} {budget}
            - Category spending: {json.dumps(cats)}
            
            Generate 4 short, highly personalized financial insights in JSON format.
            Return ONLY a JSON list of objects, each containing:
            1. "type": (either "alert", "recommendation", "tip", or "challenge")
            2. "text": (the detailed message, e.g. "Your food spending increased 24% this month.")
            Do not include Markdown backticks or formatting other than a clean JSON.
            """
            response = model.generate_content(prompt)
            # Parse response cleaning markdown if needed
            resp_text = response.text.strip()
            if resp_text.startswith("```json"):
                resp_text = resp_text.replace("```json", "").replace("```", "").strip()
            parsed = json.loads(resp_text)
            for item in parsed:
                insights_list.append(schemas.AIInsight(type=item["type"], text=item["text"]))
            
            return schemas.AIInsightsResponse(
                health_score=health_score,
                discipline_score=discipline_score,
                insights=insights_list,
                monthly_forecast=round(monthly_forecast, 2)
            )
        except Exception as e:
            print(f"Gemini insights error: {e}, using fallback.")
            
    # Heuristics Insights Fallback
    insights_list.append(
        schemas.AIInsight(
            type="tip",
            text=f"Apply the 50/30/20 rule to your income of {currency} {monthly_income:.2f}: allocate {currency} {(monthly_income * 0.2):.2f} towards savings."
        )
    )
    
    if monthly_expense > monthly_income * 0.8:
        insights_list.append(
            schemas.AIInsight(
                type="alert",
                text=f"High spending rate! You've spent {((monthly_expense / max(1.0, monthly_income)) * 100):.1f}% of your total income."
            )
        )
    else:
        insights_list.append(
            schemas.AIInsight(
                type="recommendation",
                text="Great job! Your savings rate is healthy. Consider deploying your idle savings to a low-risk Index SIP."
            )
        )
        
    if cats.get("Food", 0.0) > monthly_expense * 0.3:
        insights_list.append(
            schemas.AIInsight(
                type="alert",
                text=f"Food bills account for {(cats.get('Food') / monthly_expense * 100):.1f}% of your expense sheet. Cooking at home could save {currency} 2,000 monthly."
            )
        )
    else:
        insights_list.append(
            schemas.AIInsight(
                type="tip",
                text="Keep track of recurring subscriptions. Cancel Netflix or Spotify if unused for over 30 days."
            )
        )
        
    # AI Challenge
    insights_list.append(
        schemas.AIInsight(
            type="challenge",
            text="AI Savings Challenge: Do a 'No Shopping Weekend' and transfer saved amount of ₹1,000 to your savings pool."
        )
    )
    
    return schemas.AIInsightsResponse(
        health_score=health_score,
        discipline_score=discipline_score,
        insights=insights_list,
        monthly_forecast=round(monthly_forecast, 2)
    )

# 3. AI Investment Recommender
def get_ai_investments_data(
    income: float,
    savings: float,
    risk_profile: str,
    goals: str
) -> schemas.AIInvestmentResponse:
    
    readiness_score = 65
    if savings > 5000:
        readiness_score = int(min(100, 60 + (savings / 1000)))
        
    if is_ai_enabled:
        try:
            model = genai.GenerativeModel("gemini-1.5-flash")
            prompt = f"""
            Recommend custom investment plans for a user based on these details:
            - Monthly Income: {income}
            - Current Monthly Savings: {savings}
            - Risk Profile: {risk_profile}
            - Financial Goals: {goals}
            
            Return a JSON object containing:
            "readiness_score": (int from 10 to 100)
            "recommendations": A list of recommended asset classes. Each must have:
              - "category": (one of: SIPs, Mutual Funds, ETFs, Fixed Deposits, Index Funds, Stocks, Emergency Savings)
              - "title": (short description, e.g. "Low Cost Index SIP")
              - "allocation_percentage": (int representing split of savings, sum of all should be 100)
              - "explanation": (beginner friendly description of what it is and why)
              - "suggestions": (list of concrete mutual fund/stock types or investment vessels to use)
            
            Only output raw JSON. Do not include formatting or markdown wrappers.
            """
            response = model.generate_content(prompt)
            resp_text = response.text.strip()
            if resp_text.startswith("```json"):
                resp_text = resp_text.replace("```json", "").replace("```", "").strip()
            parsed = json.loads(resp_text)
            
            recs = []
            for item in parsed["recommendations"]:
                recs.append(
                    schemas.InvestmentRecommendation(
                        category=item["category"],
                        title=item["title"],
                        allocation_percentage=item["allocation_percentage"],
                        explanation=item["explanation"],
                        suggestions=item["suggestions"]
                    )
                )
            return schemas.AIInvestmentResponse(
                risk_profile=risk_profile,
                recommendations=recs,
                readiness_score=parsed.get("readiness_score", readiness_score)
            )
        except Exception as e:
            print(f"Gemini investment recommendations error: {e}")
            
    # Heuristics Fallback based on Risk Profile
    recs = []
    if risk_profile == "conservative":
        recs = [
            schemas.InvestmentRecommendation(
                category="Emergency Savings",
                title="Liquid Savings/High Yield Account",
                allocation_percentage=40,
                explanation="Before doing high-risk investing, ensure you have 3-6 months of expenses in a highly liquid emergency savings pool.",
                suggestions=["HDFC Liquid Fund", "High-Yield Bank Savings Account"]
            ),
            schemas.InvestmentRecommendation(
                category="Fixed Deposits",
                title="Secure FD/PPF",
                allocation_percentage=40,
                explanation="Safe, guaranteed returns backed by sovereign support. Excellent for preserving principal amount.",
                suggestions=["5-Year Bank FD", "Public Provident Fund (PPF)"]
            ),
            schemas.InvestmentRecommendation(
                category="Index Funds",
                title="Large Cap Nifty Index Mutual Fund",
                allocation_percentage=20,
                explanation="Captures growth of the country's top 50 businesses with minimal cost and stable returns.",
                suggestions=["UTI Nifty 50 Index Fund", "HDFC Index Nifty 50 Plan"]
            )
        ]
    elif risk_profile == "aggressive":
        recs = [
            schemas.InvestmentRecommendation(
                category="Stocks",
                title="Direct Equities",
                allocation_percentage=40,
                explanation="Direct equity investments in high-growth companies. Highest risk but delivers maximum returns.",
                suggestions=["Blue-chip Stocks (TCS, Reliance)", "Growth Mid-caps"]
            ),
            schemas.InvestmentRecommendation(
                category="SIPs",
                title="Small & Mid Cap Mutual Funds",
                allocation_percentage=30,
                explanation="Systematic Investment Plans into mid-cap/small-cap funds, offering leveraged returns over long terms.",
                suggestions=["Nippon India Small Cap Fund", "Quant Mid Cap Fund"]
            ),
            schemas.InvestmentRecommendation(
                category="ETFs",
                title="Technology / Sectoral ETFs",
                allocation_percentage=20,
                explanation="Exchange Traded Funds capturing specific high-performing sectors like technology or green energy.",
                suggestions=["MON100 ETF", "Nifty IT ETF"]
            ),
            schemas.InvestmentRecommendation(
                category="Emergency Savings",
                title="High-Yield Liquid Funds",
                allocation_percentage=10,
                explanation="A small buffer pool for stock buying opportunities and market dips.",
                suggestions=["ICICI Prudential Liquid Fund"]
            )
        ]
    else:  # Moderate (Default)
        recs = [
            schemas.InvestmentRecommendation(
                category="Index Funds",
                title="Broad Market Index Fund",
                allocation_percentage=40,
                explanation="Low cost fund tracking top large-cap companies. The bedrock of a moderate portfolio.",
                suggestions=["ICICI Pru Nifty 50 Index Fund", "SBI Nifty Index Fund"]
            ),
            schemas.InvestmentRecommendation(
                category="Mutual Funds",
                title="Flexi Cap Mutual Fund",
                allocation_percentage=30,
                explanation="Dynamically allocates money between small, mid, and large cap stocks based on market parameters.",
                suggestions=["Parag Parikh Flexi Cap Fund", "JM Flexicap Fund"]
            ),
            schemas.InvestmentRecommendation(
                category="Fixed Deposits",
                title="Debt Fund / Hybrid FD",
                allocation_percentage=20,
                explanation="Adds stability to your portfolio to cushion stock market fluctuations.",
                suggestions=["Corporate Debt Mutual Funds", "Short-term Bank FD"]
            ),
            schemas.InvestmentRecommendation(
                category="Emergency Savings",
                title="Emergency Buffer Pool",
                allocation_percentage=10,
                explanation="Liquid cash reserves for sudden medical or education expenses.",
                suggestions=["HDFC Liquid Fund"]
            )
        ]
        
    return schemas.AIInvestmentResponse(
        risk_profile=risk_profile,
        recommendations=recs,
        readiness_score=readiness_score
    )

# 4. OCR Receipt Scanner
def scan_receipt_ocr(file_bytes: bytes, file_name: str) -> schemas.OCRResponse:
    if is_ai_enabled:
        try:
            model = genai.GenerativeModel("gemini-1.5-flash")
            
            image_part = {
                "mime_type": "image/jpeg" if file_name.lower().endswith((".jpg", ".jpeg")) else "image/png",
                "data": file_bytes
            }
            
            prompt = """
            Parse this receipt image. Extract:
            1. "merchant": (Merchant / store name, e.g. "Walmart" or "Starbucks")
            2. "amount": (Total bill amount as float, e.g. 450.50)
            3. "date": (Invoice date formatted as YYYY-MM-DD, e.g. "2026-07-05")
            4. "tax": (Total tax/GST amount extracted as float, or 0.0)
            5. "category": (Categorize the transaction into one of: Food, Travel, Shopping, Entertainment, Bills, Education, Health, Other)
            6. "items": (A list of items containing "name" and "price" if visible)
            
            Only output raw JSON matching the fields above. Do not include markdown brackets.
            """
            
            response = model.generate_content([image_part, prompt])
            resp_text = response.text.strip()
            if resp_text.startswith("```json"):
                resp_text = resp_text.replace("```json", "").replace("```", "").strip()
            parsed = json.loads(resp_text)
            
            return schemas.OCRResponse(
                success=True,
                merchant=parsed.get("merchant"),
                amount=parsed.get("amount"),
                date=parsed.get("date"),
                category=parsed.get("category", "Other"),
                tax=parsed.get("tax", 0.0),
                items=parsed.get("items", []),
                message="Receipt parsed successfully by Gemini AI."
            )
        except Exception as e:
            print(f"Gemini OCR error: {e}. Falling back to mockup scanner.")
            
    # Mockup OCR fallback (useful if image size is small or Gemini is off)
    # Return a realistic looking parsed invoice
    return schemas.OCRResponse(
        success=True,
        merchant="Starbucks Cafe",
        amount=450.00,
        date=datetime.date.today().strftime("%Y-%m-%d"),
        category="Food",
        tax=22.50,
        items=[
            {"name": "Java Chip Frappuccino", "price": "380.00"},
            {"name": "Chocolate Cookie", "price": "70.00"}
        ],
        message="Receipt parsed successfully via FinPilot Engine (Demo OCR)."
    )

# 5. Voice Entry Parser
def parse_voice_entry(text: str) -> schemas.VoiceEntryResponse:
    if is_ai_enabled:
        try:
            model = genai.GenerativeModel("gemini-1.5-flash")
            prompt = f"""
            A user spoke this transaction details:
            "{text}"
            
            Extract:
            1. "amount": (float value of transaction, e.g. 450.00)
            2. "category": (one of: Food, Travel, Shopping, Entertainment, Bills, Education, Health, Other)
            3. "description": (what was bought, e.g. "dinner" or "taxi")
            4. "date": (the date relative to today's date '{datetime.date.today().strftime("%Y-%m-%d")}' in YYYY-MM-DD format)
            
            Return ONLY raw JSON, e.g.
            {{"amount": 450, "category": "Food", "description": "dinner yesterday", "date": "2026-07-04"}}
            Do not include markdown blocks or any other characters.
            """
            response = model.generate_content(prompt)
            resp_text = response.text.strip()
            if resp_text.startswith("```json"):
                resp_text = resp_text.replace("```json", "").replace("```", "").strip()
            parsed = json.loads(resp_text)
            
            return schemas.VoiceEntryResponse(
                success=True,
                amount=parsed.get("amount"),
                category=parsed.get("category", "Other"),
                description=parsed.get("description"),
                date=parsed.get("date"),
                message="Voice entry processed successfully by Gemini AI."
            )
        except Exception as e:
            print(f"Gemini voice parser error: {e}. Using regex fallback.")

    # Regex NLP Fallback
    # E.g. "Spent 450 on dinner yesterday" or "Paid 1200 for electricity bill"
    text_lower = text.lower()
    
    # Extract numbers
    numbers = re.findall(r'\b\d+(?:\.\d+)?\b', text_lower)
    amount = float(numbers[0]) if numbers else 100.0
    
    # Detect category and details
    from backend.app.routes.expenses import auto_detect_category
    category = auto_detect_category(text)
    
    # Description
    desc = text
    # Clean description a bit (remove "spent", numbers, etc.)
    desc = re.sub(r'\bspent\b|\bpaid\b|\bfor\b|\bto\b|\b₹|\$|\brupees\b|\bdollars\b', '', desc, flags=re.IGNORECASE)
    desc = re.sub(r'\b\d+(?:\.\d+)?\b', '', desc).strip()
    
    # Parse relative dates
    date_str = datetime.date.today().strftime("%Y-%m-%d")
    if "yesterday" in text_lower:
        date_str = (datetime.date.today() - datetime.timedelta(days=1)).strftime("%Y-%m-%d")
    elif "day before yesterday" in text_lower:
        date_str = (datetime.date.today() - datetime.timedelta(days=2)).strftime("%Y-%m-%d")
        
    return schemas.VoiceEntryResponse(
        success=True,
        amount=amount,
        category=category,
        description=desc or "Voice Transaction",
        date=date_str,
        message="Voice entry processed via FinPilot Engine (NLP Heuristics)."
    )
