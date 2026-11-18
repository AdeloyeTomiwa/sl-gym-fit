# Architecture Essentials

Canonical implementation essentials for SL_GYM.

Implementation scope is amended by `BOOTCAMP_ALIGNMENT.md` (user instruction, 2026-09-23). Follow its submission sequence and dependency choices when older source documents differ. The backend safety rules below still apply.

Source of truth:
- ARCHITECTURE_ESSENTIALS_SL_GYM.docx
- docs_source_text/ARCHITECTURE_ESSENTIALS_SL_GYM.txt

Essential rules:
- Follow the exact `WORKING_LOOP.md` sequence for every brick
- Apply `COMPLETION_STANDARD.md` before describing an end-to-end feature as complete
- Apply `FINAL_ACCEPTANCE.md` before declaring the overall project complete
- Resolve implementation tradeoffs using `DECISION_RULE.md`, with correctness and security before delivery speed
- Thin Flask routes
- Business logic in services
- Persistence in repositories
- Validate external input
- Enforce authorization server-side
- Version APIs under /api/v1
- Never trust frontend payment success
- Keep API calls behind the shared frontend client
- Keep business rules in backend services and persistence in repositories
- Do not introduce duplicate rules, fake production data or placeholder core workflows
- Document temporary scaffolding with an owner, limitation and replacement milestone
