# SGS Backend API Documentation

Generated from the FastAPI OpenAPI spec (`app.openapi()`).

- **Base URL:** `http://localhost:8000` (all endpoints are under `/api`)
- **Auth:** `POST /api/auth/login` with `{email, password}` → returns `access_token` + `refresh_token`; send `Authorization: Bearer <access_token>`
- **Interactive docs:** `http://localhost:8000/docs` (Swagger UI) / `/redoc`

**Total endpoints: 152** — 146 JSON endpoints exposed as MCP tools; 6 are file uploads (multipart) or binary downloads (marked below).

## Admin

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/admin/audit` | Get Audit Logs |  |
| GET | `/api/admin/badges` | List Badges |  |
| POST | `/api/admin/badges` | Create Badge |  |
| POST | `/api/admin/badges/sync` | Sync Badges Organization |  |
| PUT | `/api/admin/badges/{badge_id}` | Update Badge |  |
| DELETE | `/api/admin/badges/{badge_id}` | Delete Badge |  |
| PATCH | `/api/admin/badges/{badge_id}` | Toggle Badge |  |
| GET | `/api/admin/badges/{badge_id}/recipients` | Get Badge Recipients |  |
| POST | `/api/admin/intern-convert/{user_id}` | Convert Intern To Employee |  |
| GET | `/api/admin/security/login-history` | Login History |  |
| GET | `/api/admin/targets` | List Credit Targets |  |
| POST | `/api/admin/targets` | Upsert Credit Target |  |
| DELETE | `/api/admin/targets/by-scope/{scope_type}/{scope_value}` | Delete Credit Target By Scope |  |
| GET | `/api/admin/targets/overview` | Get Targets Overview |  |
| DELETE | `/api/admin/targets/{target_id}` | Delete Credit Target |  |

## Assets

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/assets` | List Assets |  |
| POST | `/api/assets` | Create Asset |  |
| GET | `/api/assets/audit-logs` | List Asset Audit Logs |  |
| GET | `/api/assets/available` | Get Available Assets |  |
| GET | `/api/assets/categories` | List Categories |  |
| POST | `/api/assets/categories` | Create Category |  |
| PUT | `/api/assets/categories/{category_id}` | Update Category |  |
| DELETE | `/api/assets/categories/{category_id}` | Delete Category |  |
| GET | `/api/assets/my` | Get My Assets |  |
| GET | `/api/assets/requests` | List Asset Requests |  |
| POST | `/api/assets/requests` | Create Asset Request |  |
| POST | `/api/assets/requests/{request_id}/acknowledge` | Acknowledge Asset Receipt |  |
| POST | `/api/assets/requests/{request_id}/approve` | Approve Asset Request |  |
| POST | `/api/assets/requests/{request_id}/manager-review` | Manager Review Request |  |
| POST | `/api/assets/requests/{request_id}/process-exchange` | Process Laptop Exchange |  |
| POST | `/api/assets/requests/{request_id}/process-return` | Process Asset Return |  |
| POST | `/api/assets/requests/{request_id}/reject` | Reject Asset Request |  |
| GET | `/api/assets/stats` | Get Asset Stats |  |
| GET | `/api/assets/team` | Get Team Assets |  |
| GET | `/api/assets/{asset_id}` | Get Asset Detail |  |
| PUT | `/api/assets/{asset_id}` | Update Asset |  |
| DELETE | `/api/assets/{asset_id}` | Delete Asset |  |
| POST | `/api/assets/{asset_id}/assign` | Assign Asset |  |
| POST | `/api/assets/{asset_id}/status` | Update Asset Status |  |
| POST | `/api/assets/{asset_id}/unassign` | Unassign Asset |  |

## Assignments

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| POST | `/api/assignments` | Assign Course |  |
| GET | `/api/assignments/admin-report` | Admin Assignment Report |  |
| GET | `/api/assignments/all` | List All Assignments |  |
| GET | `/api/assignments/mine` | List My Assignments |  |
| POST | `/api/assignments/pathway/{pathway_id}` | Assign Pathway |  |
| POST | `/api/assignments/team` | Assign To Team |  |
| PATCH | `/api/assignments/{id}` | Update Assignment |  |
| DELETE | `/api/assignments/{id}` | Delete Assignment |  |
| POST | `/api/assignments/{id}/complete` | Complete Assignment |  |

## Auth

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | Login |  |
| POST | `/api/auth/logout` | Logout |  |
| GET | `/api/auth/me` | Get Me |  |
| POST | `/api/auth/mfa/disable` | Mfa Disable |  |
| POST | `/api/auth/mfa/enable` | Mfa Enable |  |
| POST | `/api/auth/mfa/setup` | Mfa Setup |  |
| POST | `/api/auth/mfa/verify` | Mfa Verify |  |
| POST | `/api/auth/refresh` | Refresh |  |
| POST | `/api/auth/signup` | Signup |  |

## Bulk

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| POST | `/api/bulk/import-users` | Import Users | multipart/form-data file upload |

## Competency

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/competency` | List Matrix |  |
| POST | `/api/competency` | Upsert Competency |  |
| GET | `/api/competency/gap/{user_id}` | Get Gap Analysis |  |
| GET | `/api/competency/team-gap` | Get Team Gap Summary |  |
| DELETE | `/api/competency/{id}` | Delete Competency |  |

## Courses

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/courses` | List Published Courses |  |
| POST | `/api/courses` | Create Course |  |
| GET | `/api/courses/all` | List All Courses |  |
| GET | `/api/courses/{id}` | Get Course |  |
| PATCH | `/api/courses/{id}` | Update Course |  |
| DELETE | `/api/courses/{id}` | Delete Course |  |
| PATCH | `/api/courses/{id}/publish` | Publish Course |  |

## Credits

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| POST | `/api/credits` | Create Credit Entry |  |
| GET | `/api/credits/all` | List All Credits |  |
| POST | `/api/credits/expire` | Expire Old Credits |  |
| GET | `/api/credits/mine` | List My Credits |  |

## Departments

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/departments` | List Departments |  |
| POST | `/api/departments` | Create Department |  |
| GET | `/api/departments/org-chart` | Get Org Chart |  |
| PATCH | `/api/departments/{dept_id}` | Update Department |  |

## Email

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/email/automations` | List Automations |  |
| PUT | `/api/email/automations/{rule_id}` | Update Automation |  |
| GET | `/api/email/campaigns` | List Campaigns |  |
| POST | `/api/email/campaigns` | Create Campaign |  |
| GET | `/api/email/campaigns/{campaign_id}` | Get Campaign |  |
| PUT | `/api/email/campaigns/{campaign_id}` | Update Campaign |  |
| DELETE | `/api/email/campaigns/{campaign_id}` | Delete Campaign |  |
| POST | `/api/email/campaigns/{campaign_id}/cancel` | Cancel Campaign |  |
| POST | `/api/email/campaigns/{campaign_id}/send` | Send Campaign Immediately |  |
| GET | `/api/email/logs` | List Email Logs |  |
| GET | `/api/email/logs/stats` | Email Stats |  |
| GET | `/api/email/logs/{log_id}` | Get Email Log |  |
| POST | `/api/email/logs/{log_id}/retry` | Retry Email |  |
| GET | `/api/email/settings` | Get Smtp Settings |  |
| PATCH | `/api/email/settings` | Update Smtp Settings |  |
| POST | `/api/email/settings/test` | Test Smtp Endpoint |  |
| GET | `/api/email/templates` | List Email Templates |  |
| POST | `/api/email/templates` | Create Email Template |  |
| POST | `/api/email/templates/preview` | Preview Email Template |  |
| GET | `/api/email/templates/{template_id}` | Get Email Template |  |
| PUT | `/api/email/templates/{template_id}` | Update Email Template |  |
| DELETE | `/api/email/templates/{template_id}` | Delete Email Template |  |
| GET | `/api/email/track/click/{log_id}` | Track Email Click | returns file/binary |
| GET | `/api/email/track/open/{log_id}` | Track Email Open | returns file/binary |

## Evidence

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| POST | `/api/evidence` | Upload Evidence | multipart/form-data file upload |
| GET | `/api/evidence/history` | List Evidence History |  |
| GET | `/api/evidence/pending` | List Pending Evidence |  |
| GET | `/api/evidence/stats` | Get Evidence Stats |  |
| PATCH | `/api/evidence/{id}/approve` | Approve Evidence |  |
| GET | `/api/evidence/{id}/file` | Download Evidence File | returns file/binary |
| PATCH | `/api/evidence/{id}/reject` | Reject Evidence |  |

## Knowledge

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/knowledge/posts` | List Posts |  |
| POST | `/api/knowledge/posts` | Create Post |  |
| GET | `/api/knowledge/posts/{id}` | Get Post Details |  |
| DELETE | `/api/knowledge/posts/{id}` | Delete Post |  |
| PATCH | `/api/knowledge/posts/{id}/approve` | Approve Post |  |
| PATCH | `/api/knowledge/posts/{id}/archive` | Archive Post |  |
| POST | `/api/knowledge/posts/{id}/comments` | Add Comment |  |
| PATCH | `/api/knowledge/posts/{id}/reject` | Reject Post |  |

## Misc

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/` | Root |  |
| GET | `/api/health` | Health |  |

## Notifications

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/notifications` | List My Notifications |  |
| POST | `/api/notifications/generate` | Generate Notifications |  |
| POST | `/api/notifications/read-all` | Mark All Notifications Read |  |
| PATCH | `/api/notifications/{id}/read` | Mark Notification Read |  |

## Org-Chart

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/org-chart/hierarchy` | Get Org Hierarchy |  |
| PUT | `/api/org-chart/reassign` | Reassign Employee |  |

## Pathways

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/pathways` | List Pathways |  |
| POST | `/api/pathways` | Create Pathway |  |
| GET | `/api/pathways/mine` | My Pathways |  |
| GET | `/api/pathways/{pathway_id}` | Get Pathway |  |
| PATCH | `/api/pathways/{pathway_id}` | Update Pathway |  |
| DELETE | `/api/pathways/{pathway_id}` | Delete Pathway |  |

## Reports

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/reports/badges` | Get My Badges |  |
| GET | `/api/reports/dashboard-stats` | Get Dashboard Stats |  |
| GET | `/api/reports/export` | Export Report | returns file/binary |
| GET | `/api/reports/leaderboard` | Get Leaderboard |  |
| GET | `/api/reports/skills` | Get User Skills |  |
| GET | `/api/reports/team` | Get Manager Team |  |
| GET | `/api/reports/team-skills` | Get Team Skills |  |

## Skills-Catalog

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/skills-catalog` | List Skills |  |
| POST | `/api/skills-catalog` | Create Skill |  |
| GET | `/api/skills-catalog/{skill_id}` | Get Skill |  |
| PATCH | `/api/skills-catalog/{skill_id}` | Update Skill |  |
| DELETE | `/api/skills-catalog/{skill_id}` | Delete Skill |  |
| GET | `/api/skills-catalog/{skill_id}/courses` | Get Skill Courses |  |

## Users

| Method | Endpoint | Description | Notes |
|---|---|---|---|
| GET | `/api/users` | List Users |  |
| POST | `/api/users` | Create User |  |
| GET | `/api/users/eligible-collaborators` | Get Eligible Collaborators |  |
| GET | `/api/users/eligible-supervisors` | Get Eligible Supervisors |  |
| PATCH | `/api/users/{id}` | Update User |  |
| DELETE | `/api/users/{id}` | Delete User |  |
| PATCH | `/api/users/{id}/roles` | Update User Roles |  |
