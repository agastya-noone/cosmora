# COSMORA D1.1 — Artwork Reconciliation Report

## Discrepancy Summary
- Local assets in `public/cosmos/`: **13 `.webp` files**
- Pilot entity records in `data/generated/image_manifest.json`: **11 records**
- Unmapped difference: **2 files**

## Complete Asset Mapping

| File | Bytes | Dimensions | Mapped Entity / Usage | Manifest Status |
| --- | ---: | --- | --- | --- |
| `black-hole.webp` | 36,354 | 506×506 | `cosmora:black-hole/sagittarius-a-star` | `needs_review` |
| `trappist.webp` | 20,820 | 506×506 | `cosmora:exoplanet-system/trappist-1` | `needs_review` |
| `voyager.webp` | 35,258 | 506×506 | `cosmora:mission/voyager-1` | `needs_review` |
| `pillars.webp` | 75,546 | 506×506 | `cosmora:nebula/pillars-of-creation` | `needs_review` |
| `neutron.webp` | 38,176 | 506×506 | `cosmora:star/neutron-stars` | `needs_review` |
| `telescope.webp` | 57,716 | 506×506 | `cosmora:mission/event-horizon-telescope` | `needs_review` |
| `relativity.webp` | 35,310 | 506×506 | `cosmora:law/general-relativity` | `needs_review` |
| `einstein.webp` | 49,884 | 506×506 | `cosmora:physicist/albert-einstein` | `needs_review` |
| `saturn.webp` | 12,200 | 506×506 | `cosmora:planet/saturn` | `needs_review` |
| `nebula.webp` | 53,254 | 506×506 | `cosmora:phenomenon/gravitational-waves` | `needs_review` |
| `galaxy.webp` | 232,792 | 1536×1024 | `cosmora:galaxy/the-milky-way` (also hero backdrop) | `needs_review` |
| **`sun.webp`** | 51,448 | — | **Deck 02 cover** (`Stars & Stellar Evolution`) — not in 11 pilot entities | Unmapped (UI cover) |
| **`deep-field.webp`** | 57,442 | — | **Journey 02 cover** (`Our Cosmic Origins`) — not an entity | Unmapped (UI cover) |

## Licensing & Attribution Status
All 11 manifest entries remain `licenseId: "review-required"`, `creator: null`, `originalSourceUrl: null`, and `verificationStatus: "needs_review"`. No asset has been automatically marked `verified`.
