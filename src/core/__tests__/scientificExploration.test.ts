import { describe, expect, it } from 'vitest'
import { findShortestPath } from '../traversal'
import { cosmoraDataset } from '../../data'
import { UniverseController } from '../../features/universe/UniverseController'
import {
  d2eCardById,
  d2eIndex,
  formatNoPathMessage,
  getNonRejectedConnectionsForEntity,
} from '../../features/universe/journeyData'

describe('COSMORA D3-C Scientific Exploration Interactions', () => {
  it('OB-002: clears journey-owned selection on release without wiping user exploration', () => {
    const controller = new UniverseController(cosmoraDataset)

    // User selects a node directly -> owned by 'user'.
    controller.selectEntity('ent-sgr-a', false, 'user')
    expect(controller.getSnapshot().selectedId).toBe('ent-sgr-a')
    expect(controller.getSnapshot().selectionOwner).toBe('user')

    // Releasing 'journey' must NOT wipe 'user' selection.
    controller.releaseOwnedSelection('journey', false)
    expect(controller.getSnapshot().selectedId).toBe('ent-sgr-a')
    expect(controller.getSnapshot().selectionOwner).toBe('user')

    // Journey takes ownership -> releasing 'journey' clears it cleanly.
    controller.selectEntity('ent-voyager-1', false, 'journey')
    expect(controller.getSnapshot().selectedId).toBe('ent-voyager-1')
    expect(controller.getSnapshot().selectionOwner).toBe('journey')

    controller.releaseOwnedSelection('journey', false)
    expect(controller.getSnapshot().selectedId).toBeNull()
    expect(controller.getSnapshot().selectionOwner).toBe('none')
  })

  it('handles snapshot-only entities cleanly without stale focus', () => {
    const controller = new UniverseController(cosmoraDataset)

    // First select a rendered node as journey.
    controller.selectEntity('ent-sgr-a', false, 'journey')
    expect(controller.getSnapshot().selectedId).toBe('ent-sgr-a')

    // Step to snapshot-only entity ('ent-m87-star' exists in D2-E, not 11-node renderer).
    expect(d2eCardById.has('ent-m87-star')).toBe(true)
    expect(controller.index.entitiesById.has('ent-m87-star')).toBe(false)
    controller.selectEntity('ent-m87-star', false, 'journey')

    expect(controller.getSnapshot().selectedId).toBeNull()
    expect(controller.getSnapshot().selectionOwner).toBe('none')

    // Stepping back to a rendered node restores normal selection.
    controller.selectEntity('ent-eht', false, 'journey')
    expect(controller.getSnapshot().selectedId).toBe('ent-eht')
    expect(controller.getSnapshot().selectionOwner).toBe('journey')
  })

  it('tracks and clears Pull a Thread path highlights cleanly', () => {
    const controller = new UniverseController(cosmoraDataset)
    controller.setPathHighlight(['ent-sgr-a', 'ent-eht', 'ent-m87-star'])
    // Only rendered nodes are placed in pathHighlightedIds (no fake nodes).
    expect(controller.getSnapshot().pathHighlightedIds).toEqual(['ent-sgr-a', 'ent-eht'])

    controller.selectEntity('ent-sgr-a', false, 'thread')
    controller.releaseOwnedSelection('thread', false)
    expect(controller.getSnapshot().selectedId).toBeNull()
    expect(controller.getSnapshot().pathHighlightedIds).toEqual([])
  })

  it('resolves entity relationships with directionality and excludes rejected edges', () => {
    const m87Conns = getNonRejectedConnectionsForEntity('ent-m87-star')
    const toEht = m87Conns.find((c) => c.edge.id === 'edge-m87-eht')
    expect(toEht).toBeDefined()
    expect(toEht?.status).toBe('verified')
    expect(toEht?.direction).toBe('outgoing')
    expect(toEht?.otherId).toBe('ent-eht')
    expect(toEht?.edge.scientificCaveat).toBeTruthy()

    const plutoConns = getNonRejectedConnectionsForEntity('ent-pluto')
    expect(plutoConns.some((c) => c.edge.id === 'edge-pluto-saturn')).toBe(false)
  })

  it('computes deterministic Pull a Thread paths across all 4 modes on real D2-E snapshot', () => {
    const verified = findShortestPath(d2eIndex, 'ent-m87-star', 'ent-eht', { mode: 'verified_only' })
    expect(verified.found).toBe(true)
    expect(verified.steps).toHaveLength(1)
    expect(verified.steps[0].status).toBe('verified')
    expect(verified.steps[0].scientificCaveat).toBeTruthy()

    const noVerified = findShortestPath(d2eIndex, 'ent-m87-star', 'ent-voyager-1', { mode: 'verified_only' })
    expect(noVerified.found).toBe(false)
    expect(noVerified.reason).toContain('verified_only')

    const exploratory = findShortestPath(d2eIndex, 'ent-m87-star', 'ent-general-relativity', { mode: 'exploratory' })
    expect(exploratory.found).toBe(true)
    expect(exploratory.steps.every((s) => s.status === 'verified' || s.status === 'proposed')).toBe(true)

    const educational = findShortestPath(d2eIndex, 'ent-sgr-a', 'ent-einstein', { mode: 'educational' })
    expect(educational.found).toBe(true)
    expect(educational.steps.every((s) => s.status === 'verified' || s.status === 'illustrative')).toBe(true)

    const fullReview = findShortestPath(d2eIndex, 'ent-pluto', 'ent-saturn', { mode: 'full_review' })
    expect(fullReview.steps.some((s) => s.edgeId === 'edge-pluto-saturn')).toBe(false)
  })

  it('formats human-readable no-path messages without exposing internal IDs', () => {
    const msg = formatNoPathMessage('ent-general-relativity', 'ent-eht', 'verified_only')
    expect(msg).toContain('General Relativity')
    expect(msg).toContain('Event Horizon Telescope')
    expect(msg).toContain('Verified Only')
    expect(msg).not.toContain('ent-general-relativity')
    expect(msg).not.toContain('ent-eht')
    expect(msg).not.toContain('verified_only')

    const fallback = formatNoPathMessage('missing-a', 'missing-b', 'unknown_mode')
    expect(fallback).toContain('the starting entity')
    expect(fallback).toContain('the destination entity')
    expect(fallback).toContain('this traversal mode')
  })
})
