from collections import Counter

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.analysis import SessionAnalysis
from app.models.session import PracticeSession
from app.models.user import User
from app.schemas.domain import AnalysisOverviewResponse, SkillAverage
from app.services.communication_analyzer import analyze_student_turn

router = APIRouter(prefix="/analysis", tags=["Communication Analysis"])


class AnalyzeTurnRequest(BaseModel):
    text: str = Field(min_length=1, max_length=3000)
    topic: str = Field(default="", max_length=500)
    duration_ms: int | None = Field(default=None, ge=100, le=600000)
    stt_confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    pause_count: int | None = Field(default=None, ge=0, le=200)
    pause_duration_ms: int | None = Field(default=None, ge=0, le=300000)
    use_llm_enrichment: bool = False


@router.post("/turn")
async def analyze_turn_endpoint(
    payload: AnalyzeTurnRequest,
    current_user: User = Depends(get_current_user),
) -> dict:
    """
    Runs separated transcript-based and audio-based communication analysis on a
    single student turn and returns supportive instant feedback.
    Never invents pronunciation scores or infers personality from voice.
    """
    return await analyze_student_turn(
        text=payload.text,
        topic=payload.topic,
        duration_ms=payload.duration_ms,
        stt_confidence=payload.stt_confidence,
        pause_count=payload.pause_count,
        pause_duration_ms=payload.pause_duration_ms,
        use_llm_enrichment=payload.use_llm_enrichment,
    )


@router.get("/overview", response_model=AnalysisOverviewResponse)
async def get_analysis_overview(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AnalysisOverviewResponse:
    analyses = list(
        await db.scalars(
            select(SessionAnalysis)
            .options(
                selectinload(SessionAnalysis.feedback_items),
                selectinload(SessionAnalysis.session),
            )
            .join(PracticeSession, PracticeSession.id == SessionAnalysis.session_id)
            .where(PracticeSession.user_id == current_user.id)
            .order_by(SessionAnalysis.analyzed_at.desc())
        )
    )
    count = len(analyses)
    if count == 0:
        return AnalysisOverviewResponse(
            total_sessions_analyzed=0,
            avg_overall_score=0.0,
            avg_wpm=0.0,
            avg_filler_per_session=0.0,
            filler_totals={},
            skill_breakdown=[
                SkillAverage(skill="Fluency", score=0),
                SkillAverage(skill="Grammar", score=0),
                SkillAverage(skill="Vocabulary", score=0),
                SkillAverage(skill="Clarity", score=0),
                SkillAverage(skill="Pronunciation", score=0),
                SkillAverage(skill="Speaking Speed", score=0),
            ],
            recent_insights=[],
            pacing_distribution=[
                {"label": "Slow (<110)", "count": 0},
                {"label": "Optimal (110–155)", "count": 0},
                {"label": "Fast (>155)", "count": 0},
            ],
        )

    filler_counter: Counter[str] = Counter()
    slow = optimal = fast = 0
    for a in analyses:
        filler_counter.update(a.filler_breakdown_json or {})
        if a.wpm < 110:
            slow += 1
        elif a.wpm <= 155:
            optimal += 1
        else:
            fast += 1

    def avg(attr: str) -> float:
        return round(sum(getattr(a, attr) for a in analyses) / count, 1)

    insights = []
    for a in analyses[:5]:
        insights.append({
            "session_id": a.session_id,
            "title": a.session.title,
            "score": a.overall_score,
            "summary": a.summary_text,
            "date": a.analyzed_at.isoformat(),
        })

    return AnalysisOverviewResponse(
        total_sessions_analyzed=count,
        avg_overall_score=avg("overall_score"),
        avg_wpm=avg("wpm"),
        avg_filler_per_session=round(sum(a.filler_word_count for a in analyses) / count, 1),
        filler_totals=dict(filler_counter.most_common(8)),
        skill_breakdown=[
            SkillAverage(skill="Fluency", score=avg("fluency_score")),
            SkillAverage(skill="Grammar", score=avg("grammar_score")),
            SkillAverage(skill="Vocabulary", score=avg("vocabulary_score")),
            SkillAverage(skill="Clarity", score=avg("clarity_score")),
            SkillAverage(skill="Pronunciation", score=avg("pronunciation_score")),
            SkillAverage(skill="Speaking Speed", score=avg("speaking_speed_score")),
        ],
        recent_insights=insights,
        pacing_distribution=[
            {"label": "Slow (<110)", "count": slow},
            {"label": "Optimal (110–155)", "count": optimal},
            {"label": "Fast (>155)", "count": fast},
        ],
    )
