from io import BytesIO
import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from backend.app import models, schemas

def generate_pdf_report(
    user: models.User,
    finance_context: dict,
    insights: schemas.AIInsightsResponse,
    investments: schemas.AIInvestmentResponse
) -> BytesIO:
    buffer = BytesIO()
    
    # Premium theme colors
    purple_primary = HexColor("#6D28D9")  # Brand Purple
    indigo_secondary = HexColor("#4F46E5")
    slate_dark = HexColor("#0F172A")
    slate_text = HexColor("#334155")
    emerald_success = HexColor("#059669")
    rose_danger = HexColor("#E11D48")
    bg_light = HexColor("#F8FAFC")
    border_color = HexColor("#E2E8F0")

    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=45,
        bottomMargin=45
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=purple_primary,
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=slate_text,
        spaceAfter=25
    )
    
    h1_style = ParagraphStyle(
        'HeadingSection',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=slate_dark,
        spaceBefore=15,
        spaceAfter=10,
        borderColor=purple_primary,
        borderWidth=1,
        borderRadius=2,
        borderPadding=5
    )
    
    normal_style = ParagraphStyle(
        'BodyNormal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=slate_text,
        spaceAfter=8
    )
    
    bold_style = ParagraphStyle(
        'BodyBold',
        parent=normal_style,
        fontName='Helvetica-Bold'
    )
    
    th_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.white
    )
    
    td_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=slate_text
    )

    story = []

    # 1. Document Title / Header
    story.append(Paragraph("FinPilot AI — Financial Report", title_style))
    date_str = datetime.date.today().strftime("%B %d, %Y")
    story.append(Paragraph(
        f"Prepared for: <b>{user.username}</b> ({user.email}) &nbsp;|&nbsp; Date: <b>{date_str}</b> &nbsp;|&nbsp; Platform: <b>FinPilot AI</b>",
        subtitle_style
    ))
    
    story.append(Spacer(1, 10))

    # 2. Key Stats Table
    story.append(Paragraph("Monthly Financial Summary", h1_style))
    
    currency = user.currency
    income = finance_context.get("monthly_income", 0.0)
    expenses = finance_context.get("monthly_expense", 0.0)
    savings = finance_context.get("monthly_savings", 0.0)
    budget = finance_context.get("monthly_budget", 0.0)
    
    # Grid data
    stats_data = [
        [
            Paragraph(f"<b>Income</b><br/>{currency} {income:.2f}", normal_style),
            Paragraph(f"<b>Expenses</b><br/>{currency} {expenses:.2f}", normal_style),
            Paragraph(f"<b>Net Savings</b><br/>{currency} {savings:.2f}", normal_style)
        ],
        [
            Paragraph(f"<b>Budget Target</b><br/>{currency} {budget:.2f}", normal_style),
            Paragraph(f"<b>Financial Health</b><br/>{insights.health_score}/100", normal_style),
            Paragraph(f"<b>Discipline Score</b><br/>{insights.discipline_score}/100", normal_style)
        ]
    ]
    
    stats_table = Table(stats_data, colWidths=[175, 175, 175])
    stats_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), bg_light),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOX', (0,0), (-1,-1), 1, border_color),
        ('INNERGRID', (0,0), (-1,-1), 0.5, border_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 12),
        ('TOPPADDING', (0,0), (-1,-1), 12),
    ]))
    
    story.append(stats_table)
    story.append(Spacer(1, 15))

    # 3. Category Breakdown Table
    story.append(Paragraph("Category Spending Breakdown", h1_style))
    
    categories = finance_context.get("category_breakdown", {})
    
    # Table header
    cat_table_data = [[
        Paragraph("Category", th_style),
        Paragraph("Amount Paid", th_style),
        Paragraph("Percentage of Total", th_style)
    ]]
    
    for cat, val in categories.items():
        pct = (val / expenses * 100) if expenses > 0 else 0
        cat_table_data.append([
            Paragraph(cat, td_style),
            Paragraph(f"{currency} {val:.2f}", td_style),
            Paragraph(f"{pct:.1f}%", td_style)
        ])
        
    if not categories:
        cat_table_data.append([
            Paragraph("No transactions logged this month", td_style),
            Paragraph("-", td_style),
            Paragraph("-", td_style)
        ])
        
    cat_table = Table(cat_table_data, colWidths=[200, 160, 160])
    cat_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), purple_primary),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, bg_light]),
        ('BOX', (0,0), (-1,-1), 1, border_color),
        ('INNERGRID', (0,0), (-1,-1), 0.5, border_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 8),
    ]))
    
    story.append(cat_table)
    story.append(Spacer(1, 15))

    # 4. AI-generated Financial Insights
    story.append(Paragraph("AI-Generated Financial Insights", h1_style))
    
    for idx, insight in enumerate(insights.insights):
        # Color bullet based on type
        bullet = "•"
        if insight.type == "alert":
            bullet_text = f"<font color='red'><b>[ALERT]</b></font> {insight.text}"
        elif insight.type == "challenge":
            bullet_text = f"<font color='blue'><b>[CHALLENGE]</b></font> {insight.text}"
        elif insight.type == "recommendation":
            bullet_text = f"<font color='green'><b>[RECOMMENDATION]</b></font> {insight.text}"
        else:
            bullet_text = f"<b>[TIP]</b> {insight.text}"
            
        story.append(Paragraph(bullet_text, normal_style))
        story.append(Spacer(1, 4))
        
    story.append(Spacer(1, 10))

    # 5. Investment Plan
    story.append(Paragraph("AI-Generated Investment Plan", h1_style))
    story.append(Paragraph(
        f"Based on your profile risk level (<b>{investments.risk_profile.upper()}</b>) and investment readiness score (<b>{investments.readiness_score}/100</b>), here is your suggested portfolio split:",
        normal_style
    ))
    story.append(Spacer(1, 5))
    
    # Table header
    inv_table_data = [[
        Paragraph("Asset Class", th_style),
        Paragraph("Split", th_style),
        Paragraph("Detailed Recommendations & Suggestions", th_style)
    ]]
    
    for rec in investments.recommendations:
        suggs_str = ", ".join(rec.suggestions)
        desc_text = f"<b>{rec.title}</b><br/>{rec.explanation}<br/><i>Suggestions: {suggs_str}</i>"
        inv_table_data.append([
            Paragraph(rec.category, td_style),
            Paragraph(f"{rec.allocation_percentage}%", td_style),
            Paragraph(desc_text, td_style)
        ])
        
    inv_table = Table(inv_table_data, colWidths=[120, 60, 340])
    inv_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), indigo_secondary),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, bg_light]),
        ('BOX', (0,0), (-1,-1), 1, border_color),
        ('INNERGRID', (0,0), (-1,-1), 0.5, border_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('TOPPADDING', (0,0), (-1,-1), 10),
    ]))
    
    story.append(inv_table)
    
    # Build Document
    doc.build(story)
    buffer.seek(0)
    return buffer
