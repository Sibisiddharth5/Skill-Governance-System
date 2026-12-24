from app.schemas.auth import LoginRequest, SignupRequest, Token, TokenData
from app.schemas.user import UserRoleSchema, ProfileSchema, ProfileUpdate, ProfileWithRoles
from app.schemas.course import CourseSchema, CourseCreate, CourseUpdate, CourseDetail, CourseFeeSchema, CourseSkillMapSchema
from app.schemas.assignment import AssignmentSchema, AssignmentCreate, AssignmentUpdate, AssignmentWithCourse
from app.schemas.evidence import EvidenceSchema, EvidenceCreate, EvidenceReview, EvidenceWithDetails
from app.schemas.credit import CreditLedgerSchema, CreditLedgerCreate, CreditLedgerWithCourse, CreditTargetSchema, CreditTargetCreate
from app.schemas.knowledge import KnowledgePostSchema, KnowledgePostCreate, KnowledgePostDetail, KnowledgeCommentSchema, KnowledgeCommentCreate
from app.schemas.notification import NotificationSchema
