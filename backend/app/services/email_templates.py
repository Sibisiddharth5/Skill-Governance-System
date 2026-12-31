"""HTML email templates for all SGS automated emails."""

def _wrap(title: str, body: str) -> str:
    return f"""<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
<div style="background:#1d4ed8;padding:16px 24px;border-radius:8px 8px 0 0;">
  <h2 style="color:#fff;margin:0;">SGS — Skill Governance System</h2>
</div>
<div style="background:#f8fafc;padding:24px;border:1px solid #e2e8f0;border-radius:0 0 8px 8px;">
  <h3 style="color:#1d4ed8;margin-top:0;">{title}</h3>
  {body}
  <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;">
  <p style="font-size:12px;color:#94a3b8;">This is an automated message from the SGS platform. Please do not reply to this email.</p>
</div>
</body></html>"""


def assignment_allocated(assignee_name: str, course_name: str, deadline: str,
                         assigner_name: str, course_type: str = "") -> tuple:
    subject = f"New Course Assignment: {course_name}"
    body = f"""
<p>Hi <strong>{assignee_name}</strong>,</p>
<p>You have been assigned a new course by <strong>{assigner_name}</strong>.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;">
  <tr><td style="padding:8px;background:#eff6ff;font-weight:bold;width:140px;">Course</td>
      <td style="padding:8px;background:#eff6ff;">{course_name}</td></tr>
  <tr><td style="padding:8px;">Type</td><td style="padding:8px;">{course_type or '—'}</td></tr>
  <tr><td style="padding:8px;background:#eff6ff;">Deadline</td>
      <td style="padding:8px;background:#eff6ff;color:#dc2626;font-weight:bold;">{deadline}</td></tr>
</table>
<p>Please log in to the SGS portal, complete the course, and upload your evidence before the deadline.</p>
<p><a href="#" style="background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;display:inline-block;">Open SGS Portal</a></p>"""
    return subject, _wrap("Course Assignment", body)


def deadline_reminder(assignee_name: str, course_name: str, deadline: str, days_left: int) -> tuple:
    urgency = "🔴 Urgent" if days_left <= 1 else ("🟡 Reminder" if days_left <= 3 else "🔵 Upcoming")
    subject = f"{urgency}: {course_name} deadline in {days_left} day(s)"
    body = f"""
<p>Hi <strong>{assignee_name}</strong>,</p>
<p>This is a reminder that your assignment deadline is approaching.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;">
  <tr><td style="padding:8px;background:#eff6ff;font-weight:bold;width:140px;">Course</td>
      <td style="padding:8px;background:#eff6ff;">{course_name}</td></tr>
  <tr><td style="padding:8px;color:#dc2626;font-weight:bold;">Deadline</td>
      <td style="padding:8px;color:#dc2626;font-weight:bold;">{deadline} ({days_left} day(s) left)</td></tr>
</table>
<p>Please submit your evidence as soon as possible to avoid being marked overdue.</p>"""
    return subject, _wrap("Deadline Reminder", body)


def evidence_confirmation(assignee_name: str, course_name: str) -> tuple:
    subject = f"Evidence Submitted: {course_name}"
    body = f"""
<p>Hi <strong>{assignee_name}</strong>,</p>
<p>Your evidence for <strong>{course_name}</strong> has been successfully submitted and is now pending review.</p>
<p>You will receive another notification once your submission has been reviewed.</p>"""
    return subject, _wrap("Evidence Submitted", body)


def approval_completion(assignee_name: str, course_name: str, credits: int, reviewer_name: str) -> tuple:
    subject = f"Course Completed: {course_name} — {credits} credits awarded"
    body = f"""
<p>Hi <strong>{assignee_name}</strong>,</p>
<p>Congratulations! Your evidence for <strong>{course_name}</strong> has been approved by <strong>{reviewer_name}</strong>.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;">
  <tr><td style="padding:8px;background:#f0fdf4;font-weight:bold;width:140px;">Course</td>
      <td style="padding:8px;background:#f0fdf4;">{course_name}</td></tr>
  <tr><td style="padding:8px;background:#f0fdf4;">Credits Awarded</td>
      <td style="padding:8px;background:#f0fdf4;color:#16a34a;font-weight:bold;">+{credits}</td></tr>
</table>
<p>Your credit balance has been updated. Keep up the great work!</p>"""
    return subject, _wrap("🎉 Course Completed", body)


def evidence_rejected(assignee_name: str, course_name: str, reason: str, reviewer_name: str) -> tuple:
    subject = f"Evidence Rejected: {course_name} — Action Required"
    body = f"""
<p>Hi <strong>{assignee_name}</strong>,</p>
<p>Your evidence submission for <strong>{course_name}</strong> has been reviewed by <strong>{reviewer_name}</strong> and was not approved.</p>
<div style="background:#fef2f2;border-left:4px solid #dc2626;padding:12px 16px;margin:16px 0;border-radius:4px;">
  <strong>Reason:</strong> {reason}
</div>
<p>Please review the feedback, make the necessary corrections, and re-upload your evidence.</p>"""
    return subject, _wrap("Evidence Rejected", body)


def overdue_notification(assignee_name: str, course_name: str, deadline: str, days_overdue: int) -> tuple:
    subject = f"⚠️ Overdue Assignment: {course_name}"
    body = f"""
<p>Hi <strong>{assignee_name}</strong>,</p>
<p>Your assignment for <strong>{course_name}</strong> is now overdue by <strong>{days_overdue} day(s)</strong>.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;">
  <tr><td style="padding:8px;background:#fef2f2;font-weight:bold;width:140px;">Course</td>
      <td style="padding:8px;background:#fef2f2;">{course_name}</td></tr>
  <tr><td style="padding:8px;background:#fef2f2;color:#dc2626;">Original Deadline</td>
      <td style="padding:8px;background:#fef2f2;color:#dc2626;">{deadline}</td></tr>
</table>
<p>Please submit your evidence immediately or contact your manager to discuss an extension.</p>"""
    return subject, _wrap("⚠️ Overdue Assignment", body)


def manager_escalation(manager_name: str, employee_name: str, course_name: str,
                        deadline: str, days_overdue: int) -> tuple:
    subject = f"Escalation: {employee_name} overdue on {course_name}"
    body = f"""
<p>Hi <strong>{manager_name}</strong>,</p>
<p>This is an escalation notice. A team member has not completed their assigned course.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;">
  <tr><td style="padding:8px;background:#fef2f2;font-weight:bold;width:140px;">Employee</td>
      <td style="padding:8px;background:#fef2f2;">{employee_name}</td></tr>
  <tr><td style="padding:8px;background:#fef2f2;">Course</td>
      <td style="padding:8px;background:#fef2f2;">{course_name}</td></tr>
  <tr><td style="padding:8px;background:#fef2f2;color:#dc2626;">Overdue By</td>
      <td style="padding:8px;background:#fef2f2;color:#dc2626;">{days_overdue} day(s) (deadline: {deadline})</td></tr>
</table>
<p>Please follow up with <strong>{employee_name}</strong> to ensure timely completion or to arrange an extension.</p>"""
    return subject, _wrap("Escalation Alert", body)


def account_created(user_name: str, email: str, role: str = "") -> tuple:
    subject = "Your SGS account has been created"
    body = f"""
<p>Hi <strong>{user_name or 'there'}</strong>,</p>
<p>An account has been created for you on the <strong>Skill Governance System (SGS)</strong>.</p>
<table style="border-collapse:collapse;width:100%;margin:16px 0;">
  <tr><td style="padding:8px;background:#eff6ff;font-weight:bold;width:140px;">Email</td>
      <td style="padding:8px;background:#eff6ff;">{email}</td></tr>
  <tr><td style="padding:8px;">Role</td><td style="padding:8px;">{role or 'Employee'}</td></tr>
</table>
<p>Please contact your administrator to receive your password, then sign in to the SGS portal.</p>"""
    return subject, _wrap("Welcome to SGS", body)
