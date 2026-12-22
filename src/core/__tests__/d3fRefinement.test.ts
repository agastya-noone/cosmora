import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { d2eArtwork, d2eDataset } from '../../data/d2eDataset'

describe('COSMORA D3-F Universe Experience & Visual Refinement', () => {
  it('preserves exact artwork approval counts and owner-approved CC BY 4.0 credits', () => {
    const counts = { approved: 0, needs_review: 0, rejected: 0, procedural: 0 }
    for (const item of d2eArtwork) {
      counts[item.artworkStatus]++
    }
    expect(counts).toEqual({
      approved: 2,
      needs_review: 44,
      rejected: 4,
      procedural: 10,
    })

    const m87 = d2eArtwork.find((a) => a.entityId === 'cosmora:black-hole/m87-star')
    expect(m87?.artworkStatus).toBe('approved')
    expect(m87?.licenseId).toBe('CC-BY-4.0')
    expect(m87?.creator).toBe('EHT Collaboration')

    const pillars = d2eArtwork.find((a) => a.entityId === 'cosmora:nebula/pillars-of-creation')
    expect(pillars?.artworkStatus).toBe('approved')
    expect(pillars?.licenseId).toBe('CC-BY-4.0')
    expect(pillars?.creator).toContain('Hubble Heritage Team')
  })

  it('removes leftover prototype/internal phase labels from user-facing UI components', () => {
    const uiFiles = [
      'src/features/universe/components/DeckFilterPanel.tsx',
      'src/features/universe/components/GuidedJourneyDrawer.tsx',
      'src/features/universe/components/PullAThreadDrawer.tsx',
      'src/features/universe/components/UniverseNavigation.tsx',
    ]
    const forbidden = [
      'Prototype fixture',
      'COSMORA · D2-E Curated',
      'Graph Traversal · D2-E Snapshot',
      'Loaded from D2-E snapshot',
      'Universe Explorer · V1',
    ]
    for (const rel of uiFiles) {
      const text = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8')
      for (const phrase of forbidden) {
        expect(text, `Found leftover label "${phrase}" in ${rel}`).not.toContain(phrase)
      }
    }
  })

  it('preserves disputed and unavailable facts across all 60 entities', () => {
    let disputed = 0
    let unavailable = 0
    for (const card of d2eDataset.cards) {
      for (const fact of card.facts ?? []) {
        if (fact.verificationStatus === 'disputed') disputed++
        if (fact.verificationStatus === 'unavailable') unavailable++
      }
    }
    expect(disputed).toBe(12)
    expect(unavailable).toBe(1)
  })
})
