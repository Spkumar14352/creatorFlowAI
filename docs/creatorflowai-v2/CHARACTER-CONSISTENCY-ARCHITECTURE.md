# CreatorFlowAI V2 — Character Consistency Architecture (Screen 11)

**Route:** [`src/routes/_authenticated/characters.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/characters.tsx)  
**Storage Integration:** Reuses `public.characters` (`src/lib/production/studio-workspace-store.ts`) + offline workspace cache (`cf:studio:characters:v1`).

## 1. Reusable Identity & Reference Sheet
- **9-View Reference Sheet:** `front`, `side`, `three_quarter`, `full_body`, `closeup`, `neutral`, `expression_happy`, `pose_action`, `clothing_alt`.
- **Versioning & Categories:** Supports `human`, `animated`, `animal`, `mascot`, `talking_object`, plus saved `versions[]` snapshots.
- **Cross-Studio Integration:** Characters created in `/characters` appear directly in **Screen 05 (AI Video Studio)**, **Screen 07 (Script Editor)**, **Screen 08 (Storyboard Editor)**, and **Screen 10 (Image Studio)**.

## 2. Consent, Safety & Measurement Honesty
- **Real-Person Consent Gate:** Uploads when `isRealPersonLikeness = true` require explicit `consentAttested = true` and provenance notes. Voice cloning is not exposed.
- **Deletion Protection:** `canDeleteStudioCharacter` enforces owner authorization and blocks deleting characters linked to active projects (`usedInProjectIds`) or derived child assets (`parentAssetIds`).
- **No Fake Biometric Scores:** Never fabricates face-similarity percentages (`measuredSimilarityMethod: null`).
