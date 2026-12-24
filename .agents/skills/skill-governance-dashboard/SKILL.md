---
name: skill-governance-dashboard
description: Design and build a distinctive, user-friendly dashboard UI for a skill governance system (skill registry, submissions, reviews, approvals, versions, ownership, risk, usage and audit). Use this whenever the user asks for any screen, mockup, prototype, component or front-end code that manages, reviews, approves, monitors or reports on AI or agent skills, even if they only say "skills portal", "skill catalogue", "approval queue" or "governance console".
---

# Skill governance dashboard

Build a dashboard that answers three questions within five seconds:

1. What needs my decision now?
2. Which skills are unsafe, stale or unowned?
3. Can I trust this skill, and why?

If a panel answers none of these, move it to a secondary view or remove it.

This skill assumes "skills" means reusable instruction packages used by AI agents. If the user means employee competencies, say so and adapt the data model before designing.

## 1. Check the brief

Use what the user has already said. Ask only if the answer would change the design, and ask once:

- Who uses it most: reviewers, skill authors, platform admins or leadership?
- Is there an existing brand, design system or tech stack? If so, it overrides section 4.
- Is real data available? If not, use realistic sample data and label it as sample data.

Defaults: reviewers first, desktop first, light and dark themes, one self-contained HTML file.

## 2. Domain model

**Skill:** name, plain-language purpose, owner, backup owner, team, version, state, risk tier, permissions requested, last review date, next review date, runs in 30 days, failure rate.

**Lifecycle:** Draft → In review → Approved → Published → Deprecated → Retired. A review can also return a skill as "Changes requested".

**Risk tier:**

| Tier | Meaning | Review rule |
|---|---|---|
| Low | Reads public or non-sensitive data | One reviewer |
| Medium | Reads internal data or writes drafts | One reviewer plus owner sign-off |
| High | Changes systems, sends messages or touches personal data | Two reviewers, one from security |

**Roles:** author (submits), reviewer (decides), admin (sets policy), viewer (finds and uses). Authors never approve their own skill. Show a disabled action with the reason beside it.

Treat these rules as proposals. Replace them with the organisation's real policy when known.

## 3. Screens

| Screen | Primary job | Must contain |
|---|---|---|
| Home | Triage | My review queue, attention list, lifecycle flow |
| Registry | Find a skill | Search, filters, sortable table, saved views |
| Skill detail | Judge trust | Passport, version diff, permissions, test results, history |
| Review | Decide | Diff, checklist, comments, decision bar |
| Policy | Set rules | Tiers, required reviewers, review intervals |
| Audit log | Prove what happened | Who, what, when, before and after, export |

Home layout on desktop:

```
+------+--------------------------------------------------+
| Nav  | Search skills, owners, teams           [Submit]  |
|      +--------------------------------------------------+
|      | Lifecycle rail: Draft 12 | Review 7 | ... 3      |
|      +-------------------------------+------------------+
|      | Waiting for your decision     | Needs attention  |
|      | (oldest and riskiest first)   | unowned, overdue |
|      +-------------------------------+------------------+
|      | Recent changes                                   |
+------+--------------------------------------------------+
```

Keep navigation to five or six items. Align text left and numbers right.

## 4. Visual identity: "the register"

The look is a well-kept official register: calm, exact and easy to scan. Spend the boldness on the skill passport and keep everything else quiet.

**Colour tokens**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--page` | #F3F5FA | #141A2E | Background |
| `--surface` | #FFFFFF | #1D2540 | Panels, tables |
| `--ink` | #1B2340 | #EEF0F8 | Text |
| `--muted` | #555E75 | #ADB5CC | Secondary text |
| `--action` | #2F55D4 | #93AAFF | Links, primary buttons |
| `--on-action` | #FFFFFF | #141A2E | Text on primary buttons |
| `--ok` | #176B4D | #6FD3A8 | Approved, healthy |
| `--warn` | #8A5200 | #F0B65A | Due soon, medium risk |
| `--danger` | #AD1F45 | #FF93AB | High risk, overdue, failed |

Status colour always comes with a word and a shape or icon, never colour alone.

**Type**

- Headings and skill names: Bricolage Grotesque, weight 600.
- Body, tables and controls: Atkinson Hyperlegible, chosen because similar characters stay distinct in IDs and version numbers.
- Sizes: 13, 15, 18, 24 and 32px. Use tabular figures where the font supports them.
- Use sentence case everywhere. Always give a system font fallback.

**Shape and space**

- 4px spacing grid. Table rows 44px, with a compact option at 36px.
- Radius shows hierarchy: controls 6px, panels 10px, passport 16px.
- Separate with spacing and 1px rules. Reserve shadows for drawers and menus.

## 5. Signature components

**Skill passport.** The header of every skill detail page. It holds the name, purpose, owner, version, risk tier and a row of **stamps**, one per required check (security, privacy, testing, owner sign-off).

- A passed check is a solid stamp with reviewer and date.
- A pending check is a dashed outline with who it is waiting on.
- A failed or expired check is marked in `--danger` with the reason.
- A new version that changes permissions clears the affected stamps.

A small passport variant (stamps only) appears in table rows and the review queue, so trust reads the same way everywhere.

**Lifecycle rail.** One horizontal band showing the count in each state. Selecting a state filters the list below. It is the main "chart"; do not add donuts that repeat it.

**Decision bar.** Fixed to the bottom of the review screen with "Approve", "Request changes" and "Reject". Rejecting or requesting changes requires a comment. Approving a high-risk skill shows the permissions being granted before confirmation.

## 6. Usability rules

- Any pending review is reachable in two clicks from Home.
- Filters persist in the URL where hosting allows, and show as removable chips.
- Open row previews in a side drawer so the list keeps its place.
- Offer keyboard shortcuts in review (J and K to move, A to approve with confirmation) and list them under "?".
- Bulk actions apply to low-risk skills only.
- Offer undo for reversible actions. Confirm irreversible ones inside the page and name the consequence.
- Explain scores. If a health score appears, show what goes into it.
- Animate only in response to a user action, and respect reduced motion.

## 7. Words and states

Use the user's words: "Request changes", not "Set status to CR". A button and its confirmation match: "Publish" leads to "Published".

| State | Example |
|---|---|
| Empty queue | "No reviews waiting for you. Browse the registry." |
| No results | "No skills match these filters. Clear filters." |
| Load failed | "Couldn't load the queue. Try again." |
| No permission | "Only a second reviewer can approve this skill." |

Design loading, empty, error and permission states for every panel that fetches data.

## 8. Accessibility and responsiveness

- Meet WCAG 2.2 AA: 4.5:1 text contrast, visible focus, full keyboard use, targets at least 24px.
- Use real table, button and heading elements. Announce status changes with a live region.
- Below 900px, stack the Home columns with the review queue first. Below 600px, turn table rows into compact cards.

## 9. Build process

1. State the primary user, the screen being built and any assumptions in two or three lines.
2. Define tokens as CSS variables before writing components.
3. Build the passport first, then the queue, then the rest.
4. Use 8 to 12 sample skills that include awkward cases: no owner, long name, expired check, high risk awaiting a second reviewer.
5. Make filtering, the drawer and the decision flow actually work in prototypes.
6. Keep permission checks on the server in production. Hiding a button is not access control.

## 10. Check before delivering

- [ ] A new user can find what needs a decision within five seconds.
- [ ] Every status is readable without colour.
- [ ] Self-approval is blocked and the reason is visible.
- [ ] Both themes are legible and keyboard focus is visible.
- [ ] Nothing overflows at 375px wide.
- [ ] Sample data is labelled, and no control is a silent dead end.