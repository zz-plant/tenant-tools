# Rules Changelog (Chicago / Cook County / Illinois) — last 5 years

This changelog tracks *rule artifacts used by Building Ledger* (not every housing law change).
Dates reflect when a rule artifact is known to have changed or been (re)published.

## 2021
- **Cook County Residential Tenant Landlord Ordinance (RTLO)** took effect (June 1, 2021). (Cook County applies outside the City of Chicago; this repo currently tracks Cook County eviction execution rules separately.)
- **Chicago security deposit interest rate** published as **0.01%** for 2021.

## 2022
- Chicago security deposit interest rate published as **0.01%** for 2022.

## 2023
- Chicago security deposit interest rate published as **0.01%** for 2023.

## 2024
- City of Chicago indicates **RLTO Summary effective as of May 1, 2024** (PDF links posted on the City RLTO page).
- Chicago security deposit interest rate published as **0.01%** for 2024.

## 2025
- Chicago security deposit interest rate published as **0.01%** for 2025.

## 2026
- Chicago security deposit interest rate published as **0.01%** for 2026.
- Cook County Sheriff guidance continues to state the Sheriff is the only entity that may evict a tenant.
- **2026-06-29:** Chicago **Protecting Renters Ordinance (PRO)** introduced. It would amend most of the RLTO. Tracked as `proposed` versions in `chicago/rlto_provisions.json` and in `proposals.json`. Not law.
- **2026-07-15:** Alternative **FAIR** ordinance introduced. Tracked in `proposals.json`. Not law.
- **2026-09-16:** Housing Committee advanced a PRO substitute (12-9). Full Council vote deferred on 2026-09-23 and 2026-09-29. Next meeting 2026-10-14.
- **2026-10-07 (repo review):**
  - RLTO summary link now points to the City's current summary (revised December 2023, in effect since May 1, 2024), in English and Spanish. The old `RLTOEnglish.pdf` link was a 2011 scan.
  - Added `chicago/rlto_provisions.json` with cited RLTO rules: notice address (5-12-090), 14-day repair request (5-12-110), essential services 24/72 hours (5-12-110(f)), entry notice (5-12-050), retaliation (5-12-150), deposit return (5-12-080), lockouts (5-12-160).
  - Heat rule: added the City's exceptions for buildings with one heat-and-cooling system and for units with their own heater. Fixed the City heat page URL.
- **2026-12-24 (lockout and deposit help):**
  - Added `chicago/lockout_help.json`: who to call in a lockout, with sources and its own check date.
  - Lockouts (5-12-160): added that the rule also covers owner-occupied buildings with six or fewer units (5-12-020(a)).
  - Deposit return (5-12-080): added that the rule does not cover those buildings (5-12-020(a)), and `move_out_deadlines` (30 and 45 days) for the dates in the notice builder.
  - Only these two rules were checked again, against the 2026 City Clerk print of Chapter 5-12, so `last_reviewed` for the pack did not change.

## Source links
- Chicago RLTO page: https://www.chicago.gov/city/en/depts/doh/provdrs/landlords/svcs/residential-landlord-and-tenant-ordinance.html
- RLTO Summary (English PDF, revised December 2023): https://www.chicago.gov/content/dam/city/depts/doh/RLTO/RLTO%20Summary_2023_EN_FINAL.pdf
- RLTO Summary (Spanish PDF, revised December 2023): https://www.chicago.gov/content/dam/city/depts/doh/RLTO/RLTO%20Summary_2023_ES-US.pdf
- Protecting Renters Ordinance page: https://www.chicago.gov/city/en/depts/doh/provdrs/renters/svcs/protecting-renters-ordinance.html
- Chicago Security Deposit Interest Rates: https://www.chicago.gov/city/en/depts/doh/provdrs/landlords/svcs/security-deposit-interest-rates.html
- Cook County Sheriff eviction guides: 
  - https://cookcountysheriffil.gov/evictions/eviction-procedure-plaintiffs-guide/
  - https://cookcountysheriffil.gov/evictions/eviction-procedure-defendants-guide/
- Chicago heat ordinance (311): https://311.chicago.gov/s/article/Chicago-heat-ordinance?language=en_US
