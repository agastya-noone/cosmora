# COSMORA — Entity-Level Verification Policy (D2-D)

An entity may receive `verificationStatus: "verified"` **only when all 5 criteria are met**:
1. **Canonical identity established** (unique `canonicalId` and verified external catalogue ID where applicable).
2. **Primary authoritative source attached** (institutional observatory, agency, archive, or peer-reviewed publication).
3. **Scientific description reviewed** for factual accuracy and separated from editorial hook.
4. **Key displayed facts supported** with units, source field provenance, and uncertainties where available.
5. **No unresolved critical contradiction** affecting displayed claims.

## Independence Rules
- Entity verification does **NOT** automatically approve artwork (`artworkStatus` is independent).
- Entity verification does **NOT** automatically promote incident relationships to `verified`.
- If only a subset of facts is verified, the entity stays `needs_review` while preserving fact-level statuses.
