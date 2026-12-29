# Tenant Tools: vision

**Shared issue tracking for tenants.**

Tenant Tools is a small web app. Residents use it to log building issues, coordinate quietly with neighbors, and write clear notices that leave a dated record.

It is designed for:
- first-time renters
- immigrants / ESL tenants
- residents under stress who need a form to fill in more than a place to write

---

## What this tool does

Tenant Tools helps residents:

- Log building issues with minimal input (issue type + start date)
- Add themselves to an issue without writing (“me too”)
- Upload evidence once and attach it to the issue
- See how long an issue has been open
- See when an issue affects multiple residents
- Generate neutral, copy-pasteable repair notices
- Send follow-ups without rewriting messages
- Export summaries for inspectors or legal aid

It records facts and dates, and shows when an issue repeats or affects several residents.

---

## What this tool does *not* do

Tenant Tools deliberately does **not**:

- Host discussions or comment threads
- Allow long free-text complaints
- Encourage public callouts or naming individuals
- Require users to know legal language
- Replace legal advice or tenant organizations

---

## Core design principles

- **Structure over tone**  
  Users should not have to “sound official.” The app lays the notice out for them.

- **Facts only, by default**  
  Being upset is fair, but emotional language weakens a record, so the UI limits it.

- **Aggregation over escalation**  
  Patterns matter more than severity. “Me too” is a primary action.

- **Time**  
  The app shows how long an issue has been open, and offers the next step when enough time has passed.

- **Safety first**  
  Participation is anonymous by default. Sharing is controlled.

---

## Chicago-aware (configurable)

The MVP is tuned for Chicago / Cook County workflows, including:

- Written notice expectations
- Essential services (heat, water, power)
- 48-hour entry norms
- 311 inspection pathways
- Security deposit deadlines
- Sheriff-only eviction enforcement

These rules are **configuration**, not hard-coded assumptions.

---

## High-level data model

- **Building**: address, visibility mode
- **Issue**: type, start date, status
- **Report**: individual participation (“me too”)
- **Evidence**: photos/videos attached to issues
- **Session**: anonymous, building-scoped identity
- **Steward role**: light review + export

No names.  
No landlord access.  
No public write access.

---

## Visibility modes

### Private (default)
- Resident-only access
- Full issue details and evidence
- Notice generation and exports

### Public (optional, restricted)
- Read-only summaries
- No unit identifiers
- No evidence access
- Aggregated counts only

Public mode is opt-in and constrained to reduce risk.

---

## Intended use

Tenant Tools is meant to:
- make the next step clear
- show residents when neighbors have the same problem
- keep people from hurting their own case
- show how long a problem has gone on

It is not meant to shame, threaten, stir up outrage, or replace collective organizing.

---

## Contribution guidelines (short version)

If you contribute:

- Choose clear over clever, and boring over expressive
- When safety and exposure conflict, choose safety
- Write for tired people on bad days

Features that increase risk for vulnerable users will be rejected.

---

## License

cc0
