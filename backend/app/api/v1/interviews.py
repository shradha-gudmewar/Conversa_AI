from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.practice import InterviewTemplate
from app.models.user import User
from app.schemas.domain import (
    CreateInterviewSessionRequest,
    InterviewTemplateResponse,
    PracticeSessionDetailResponse,
)
from app.services.session_service import create_interview_session, serialize_session

router = APIRouter(prefix="/interviews", tags=["Interview Practice"])


@router.get("/presets", response_model=list[InterviewTemplateResponse])
async def list_interview_presets(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[InterviewTemplateResponse]:
    presets = await db.scalars(
        select(InterviewTemplate).where(InterviewTemplate.is_active.is_(True))
    )
    return [InterviewTemplateResponse.model_validate(p) for p in presets]


@router.post("/sessions", response_model=PracticeSessionDetailResponse, status_code=201)
async def create_interview(
    payload: CreateInterviewSessionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PracticeSessionDetailResponse:
    session_obj = await create_interview_session(
        db=db,
        user_id=current_user.id,
        job_role=payload.job_role,
        company_type=payload.company_type,
        experience_level=payload.experience_level,
        interview_type=payload.interview_type,
        question_count=payload.question_count,
        target_duration_sec=payload.target_duration_sec,
        resume_summary=payload.resume_summary,
        template_slug=payload.template_slug,
    )
    return PracticeSessionDetailResponse(**serialize_session(session_obj, include_messages=True))
