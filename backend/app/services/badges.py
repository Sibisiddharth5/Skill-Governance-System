"""Badge award engine — evaluates active badge criteria after credit/approval events.

Auto-evaluates `credits`, `completions`, and `skill` criteria against unified user totals.
Credits include both Course Credits (CreditLedger) and Skill Credits (SkillCatalog).
"""

import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql import func

from app.models.badge import Badge, UserBadge, CriteriaType
from app.models.assignment import Assignment, AssignmentStatus
from app.services.credit_service import get_user_credits_breakdown


async def maybe_award_badges(db: AsyncSession, user_id: str, year: Optional[int] = None) -> List[str]:
    """Award any badges the user has newly qualified for. Returns awarded badge names."""
    if year is None:
        year = datetime.now().year

    # 1. Fetch unified credit & completion breakdown
    breakdown = await get_user_credits_breakdown(db, user_id, year)
    total_credits = breakdown.get("total_credits", 0)
    total_completed = breakdown.get("completed_courses_count", 0)
    total_skills = breakdown.get("achieved_skills_count", 0)

    # 2. Existing awards for this user
    stmt_have = select(UserBadge.badge_id).where(UserBadge.user_id == user_id)
    have = set((await db.execute(stmt_have)).scalars().all())

    # 3. Active badges in catalog
    stmt_badges = select(Badge).where(Badge.is_active == True)
    badges = (await db.execute(stmt_badges)).scalars().all()

    awarded: List[str] = []
    for badge in badges:
        if badge.id in have:
            continue
        qualifies = False
        val = badge.criteria_value or 0
        if badge.criteria_type == CriteriaType.credits:
            qualifies = total_credits >= val
        elif badge.criteria_type == CriteriaType.completions:
            qualifies = total_completed >= val
        elif badge.criteria_type == CriteriaType.skill:
            qualifies = total_skills >= val

        if not qualifies:
            continue

        db.add(UserBadge(
            id=str(uuid.uuid4()),
            user_id=user_id,
            badge_id=badge.id,
            awarded_at=datetime.now(),
        ))
        awarded.append(badge.name)

    if awarded:
        await db.commit()
    return awarded


async def sync_all_user_badges(db: AsyncSession) -> Dict[str, List[str]]:
    """Evaluates and awards badges for all active profiles across the organization."""
    from app.models.user import Profile
    stmt_users = select(Profile.id).where(Profile.is_active == True)
    user_ids = (await db.execute(stmt_users)).scalars().all()

    awarded_summary: Dict[str, List[str]] = {}
    for uid in user_ids:
        newly_awarded = await maybe_award_badges(db, uid)
        if newly_awarded:
            awarded_summary[uid] = newly_awarded

    return awarded_summary

