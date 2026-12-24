import asyncio
from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy.sql import func
from typing import List, Optional
import uuid

from app.database import get_db
from app.auth.deps import get_current_user
from app.models.user import Profile, AppRole
from app.models.course import Course
from app.models.knowledge import KnowledgePost, KnowledgeComment
from app.schemas.knowledge import KnowledgePostSchema, KnowledgePostCreate, KnowledgePostDetail, KnowledgeCommentSchema, KnowledgeCommentCreate
from app.audit_hook import log_audit_action
from pydantic import BaseModel

class PostApprovePayload(BaseModel):
    visibility: Optional[str] = None
    override_reason: Optional[str] = None

class PostRejectPayload(BaseModel):
    rejection_reason: str
    override_reason: Optional[str] = None

router = APIRouter(prefix="/knowledge", tags=["knowledge"])

@router.get("/posts", response_model=List[KnowledgePostSchema])
async def list_posts(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    stmt = (
        select(KnowledgePost)
        .options(selectinload(KnowledgePost.comments), selectinload(KnowledgePost.course))
        .order_by(KnowledgePost.created_at.desc())
    )
    res = await db.execute(stmt)
    all_posts = res.scalars().all()

    if is_admin:
        posts = all_posts
    else:
        # Pre-fetch author reporting_manager_ids for team visibility checks
        all_author_ids = {p.author_id for p in all_posts}
        author_manager_map: dict = {}
        if all_author_ids:
            stmt_am = select(Profile.id, Profile.reporting_manager_id).where(
                Profile.id.in_(list(all_author_ids))
            )
            res_am = await db.execute(stmt_am)
            author_manager_map = {row[0]: row[1] for row in res_am.all()}

        # Manager's direct report IDs (for seeing submitted posts)
        team_ids: set = set()
        if is_manager:
            stmt_team = select(Profile.id).where(Profile.reporting_manager_id == current_user.id)
            res_team = await db.execute(stmt_team)
            team_ids = {row[0] for row in res_team.all()}

        posts = []
        for p in all_posts:
            if p.status == "shared":
                if p.visibility == "team":
                    # "team" scope: visible to users with the same reporting manager as the author,
                    # to the author's manager, and to the author themselves
                    author_mgr = author_manager_map.get(p.author_id)
                    in_same_team = bool(author_mgr and current_user.reporting_manager_id == author_mgr)
                    is_authors_manager = bool(author_mgr and current_user.id == author_mgr)
                    if in_same_team or is_authors_manager or p.author_id == current_user.id:
                        posts.append(p)
                else:
                    # "org" or unknown → visible to everyone
                    posts.append(p)
            elif p.author_id == current_user.id and p.status != "archived":
                # Authors see all their own posts except archived ones
                posts.append(p)
            elif is_manager and p.status == "submitted" and p.author_id in team_ids:
                # Managers see submitted posts from their direct reports
                posts.append(p)

    # Pre-fetch author profiles
    author_ids = {p.author_id for p in posts}
    author_names = {}
    if author_ids:
        stmt_a = select(Profile.id, Profile.full_name).where(Profile.id.in_(list(author_ids)))
        res_a = await db.execute(stmt_a)
        author_names = {row[0]: row[1] for row in res_a.all()}

    result = []
    for p in posts:
        schema = KnowledgePostSchema.from_orm(p)
        schema.author_name = author_names.get(p.author_id)
        schema.course_name = p.course.name if p.course else None
        schema.comments_count = len(p.comments)
        result.append(schema)

    return result

@router.post("/posts", response_model=KnowledgePostSchema)
async def create_post(
    payload: KnowledgePostCreate,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    post_id = str(uuid.uuid4())
    post = KnowledgePost(
        id=post_id,
        author_id=current_user.id,
        title=payload.title,
        body=payload.body,
        course_id=payload.course_id,
        skill_tags=payload.skill_tags,
        visibility=payload.visibility
    )
    db.add(post)
    await db.commit()

    # Reload with course joined
    stmt = (
        select(KnowledgePost)
        .where(KnowledgePost.id == post_id)
        .options(selectinload(KnowledgePost.course))
    )
    res = await db.execute(stmt)
    created_p = res.scalar_one()

    schema = KnowledgePostSchema.from_orm(created_p)
    schema.author_name = current_user.full_name
    schema.course_name = created_p.course.name if created_p.course else None
    schema.comments_count = 0

    asyncio.ensure_future(log_audit_action(
        action="KNOWLEDGE_POST_CREATED",
        entity_type="knowledge_post",
        entity_id=post_id,
        after_data={"title": payload.title, "visibility": payload.visibility},
        actor_id=current_user.id
    ))
    return schema

@router.get("/posts/{id}", response_model=KnowledgePostDetail)
async def get_post_details(
    id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(KnowledgePost)
        .where(KnowledgePost.id == id)
        .options(
            selectinload(KnowledgePost.course),
            selectinload(KnowledgePost.comments).selectinload(KnowledgeComment.author)
        )
    )
    res = await db.execute(stmt)
    post = res.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    stmt_author = select(Profile.full_name).where(Profile.id == post.author_id)
    res_author = await db.execute(stmt_author)
    author_name = res_author.scalar_one_or_none()

    comment_schemas = []
    for c in post.comments:
        c_schema = KnowledgeCommentSchema.from_orm(c)
        c_schema.author_name = c.author.full_name
        comment_schemas.append(c_schema)

    detail = KnowledgePostDetail.from_orm(post)
    detail.author_name = author_name
    detail.course_name = post.course.name if post.course else None
    detail.comments_count = len(post.comments)
    detail.comments = comment_schemas
    return detail

@router.post("/posts/{id}/comments", response_model=KnowledgeCommentSchema)
async def add_comment(
    id: str,
    payload: KnowledgeCommentCreate,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt_post = select(KnowledgePost).where(KnowledgePost.id == id)
    res_post = await db.execute(stmt_post)
    if not res_post.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Post not found")

    comment_id = str(uuid.uuid4())
    comment = KnowledgeComment(
        id=comment_id,
        post_id=id,
        author_id=current_user.id,
        body=payload.body
    )
    db.add(comment)
    await db.commit()

    stmt = select(KnowledgeComment).where(KnowledgeComment.id == comment_id)
    res = await db.execute(stmt)
    created_c = res.scalar_one()

    schema = KnowledgeCommentSchema.from_orm(created_c)
    schema.author_name = current_user.full_name
    return schema

@router.patch("/posts/{id}/approve")
async def approve_post(
    id: str,
    payload: PostApprovePayload = PostApprovePayload(),
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    if not is_admin and not is_manager:
        raise HTTPException(status_code=403, detail="Managers and admins only")

    stmt = select(KnowledgePost).where(KnowledgePost.id == id)
    res = await db.execute(stmt)
    post = res.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    # Managers can only review posts from their own direct reports
    if not is_admin:
        stmt_author = select(Profile.reporting_manager_id).where(Profile.id == post.author_id)
        res_author = await db.execute(stmt_author)
        author_manager_id = res_author.scalar_one_or_none()
        if author_manager_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only review posts from your direct team members"
            )

    if is_admin and post.status == "rejected":
        # Admin override of a manager's rejection — override_reason is mandatory
        if not payload.override_reason or not payload.override_reason.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Override reason is required when overriding a manager's rejection"
            )
        post.override_reason = payload.override_reason
    elif post.status not in ("submitted", "approved"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve a post with status '{post.status}'"
        )

    if payload.visibility:
        post.visibility = payload.visibility
    post.status = "shared"
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="KNOWLEDGE_POST_APPROVED",
        entity_type="knowledge_post",
        entity_id=id,
        before_data={"status": "submitted"},
        after_data={"status": "shared", "visibility": post.visibility, "override": bool(post.override_reason)},
        actor_id=current_user.id
    ))
    return {"message": "Post approved and shared"}


@router.patch("/posts/{id}/reject")
async def reject_post(
    id: str,
    payload: PostRejectPayload,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    is_manager = any(r.role == AppRole.manager for r in current_user.roles)

    if not is_admin and not is_manager:
        raise HTTPException(status_code=403, detail="Managers and admins only")

    stmt = select(KnowledgePost).where(KnowledgePost.id == id)
    res = await db.execute(stmt)
    post = res.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    # Managers can only review posts from their own direct reports
    if not is_admin:
        stmt_author = select(Profile.reporting_manager_id).where(Profile.id == post.author_id)
        res_author = await db.execute(stmt_author)
        author_manager_id = res_author.scalar_one_or_none()
        if author_manager_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only review posts from your direct team members"
            )

    if not payload.rejection_reason or not payload.rejection_reason.strip():
        raise HTTPException(status_code=400, detail="Rejection reason is required")

    if payload.override_reason:
        post.override_reason = payload.override_reason

    post.status = "rejected"
    post.rejection_reason = payload.rejection_reason
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="KNOWLEDGE_POST_REJECTED",
        entity_type="knowledge_post",
        entity_id=id,
        after_data={"rejection_reason": payload.rejection_reason},
        actor_id=current_user.id
    ))
    return {"message": "Post rejected"}


@router.patch("/posts/{id}/archive")
async def archive_post(
    id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(KnowledgePost).where(KnowledgePost.id == id)
    res = await db.execute(stmt)
    post = res.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    if post.author_id != current_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="Not authorized")

    post.status = "archived"
    await db.commit()

    asyncio.ensure_future(log_audit_action(
        action="KNOWLEDGE_POST_ARCHIVED",
        entity_type="knowledge_post",
        entity_id=id,
        actor_id=current_user.id
    ))
    return {"message": "Post archived"}


@router.delete("/posts/{id}")
async def delete_post(
    id: str,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(KnowledgePost).where(KnowledgePost.id == id)
    res = await db.execute(stmt)
    post = res.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    is_admin = any(r.role == AppRole.admin for r in current_user.roles)
    if post.author_id != current_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to delete this post")

    await db.delete(post)
    await db.commit()
    return {"message": "Post deleted successfully"}
