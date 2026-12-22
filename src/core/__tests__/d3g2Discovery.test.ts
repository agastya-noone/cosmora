import { describe, expect, it } from 'vitest'
import { classifyRelationshipStatus } from '../semantics'
import { d2eDataset } from '../../data'
import { UniverseController } from '../../features/universe/UniverseController'

describe('COSMORA D3-G2 Discovery Interactions & Deck Exploration', () => {
  it('sets and clears deck hover tooltip without changing selection or ownership', () => {
    const controller = new UniverseController(d2eDataset)
    const firstDeck = d2eDataset.decks[0]
    const firstEntity = d2eDataset.cards[0]

    controller.selectEntity(firstEntity.id, false, 'user')
    expect(controller.getSnapshot().selectedId).toBe(firstEntity.id)
    expect(controller.getSnapshot().selectionOwner).toBe('user')

    // Hovering a deck must never change selection or camera ownership.
    controller.setHoveredDeck(firstDeck.id, 320, 240, true)
    const hovered = controller.getSnapshot()
    expect(hovered.hoveredDeckId).toBe(firstDeck.id)
    expect(hovered.deckHoverTooltip?.deckId).toBe(firstDeck.id)
    expect(hovered.deckHoverTooltip?.title).toBe(firstDeck.title)
    expect(hovered.deckHoverTooltip?.entityCount).toBeGreaterThan(0)
    expect(hovered.selectedId).toBe(firstEntity.id)
    expect(hovered.selectionOwner).toBe('user')

    // Clearing deck hover cleans both hoveredDeckId and tooltip.
    controller.setHoveredDeck(null)
    const cleared = controller.getSnapshot()
    expect(cleared.hoveredDeckId).toBeNull()
    expect(cleared.deckHoverTooltip).toBeNull()
  })

  it('clears hoveredDeckId automatically when that deck is toggled off or reset', () => {
    const controller = new UniverseController(d2eDataset)
    const deck = d2eDataset.decks[1]

    controller.setHoveredDeck(deck.id, 100, 120, true)
    expect(controller.getSnapshot().hoveredDeckId).toBe(deck.id)

    controller.toggleDeck(deck.id)
    expect(controller.getSnapshot().hoveredDeckId).toBeNull()
    expect(controller.getSnapshot().deckHoverTooltip).toBeNull()

    // Inactive decks cannot be hovered.
    controller.setHoveredDeck(deck.id, 100, 120, true)
    expect(controller.getSnapshot().hoveredDeckId).toBeNull()

    // Reset clears any active hover state.
    controller.showAllDecks()
    controller.setHoveredDeck(deck.id, 100, 120, true)
    controller.resetView()
    expect(controller.getSnapshot().hoveredDeckId).toBeNull()
    expect(controller.getSnapshot().hoveredEdgeId).toBeNull()
  })

  it('preserves relationship statuses during edge hover and clears cleanly on selection change', () => {
    const controller = new UniverseController(d2eDataset)
    const verifiedEdge = d2eDataset.edges.find((e) => classifyRelationshipStatus(e) === 'verified')
    const proposedEdge = d2eDataset.edges.find((e) => classifyRelationshipStatus(e) === 'proposed')
    const illustrativeEdge = d2eDataset.edges.find((e) => classifyRelationshipStatus(e) === 'illustrative')

    expect(verifiedEdge).toBeDefined()
    expect(proposedEdge).toBeDefined()
    expect(illustrativeEdge).toBeDefined()

    controller.setHoveredEdge(proposedEdge!.id)
    expect(controller.getSnapshot().hoveredEdgeId).toBe(proposedEdge!.id)
    expect(classifyRelationshipStatus(proposedEdge!)).toBe('proposed')

    controller.setHoveredEdge('nonexistent-edge-id')
    expect(controller.getSnapshot().hoveredEdgeId).toBeNull()

    controller.setHoveredEdge(illustrativeEdge!.id)
    expect(controller.getSnapshot().hoveredEdgeId).toBe(illustrativeEdge!.id)
    controller.clearSelection()
    expect(controller.getSnapshot().hoveredEdgeId).toBeNull()
  })

  it('tracks contextual discovery flags accurately without affecting journey/thread ownership', () => {
    const controller = new UniverseController(d2eDataset)
    expect(controller.getSnapshot().discoveryFlags).toEqual({
      exploredDeck: false,
      selectedEntity: false,
      followedConnection: false,
    })

    // Journey selection must not falsely mark user entity discovery.
    controller.selectEntity(d2eDataset.cards[0].id, false, 'journey')
    expect(controller.getSnapshot().discoveryFlags.selectedEntity).toBe(false)
    expect(controller.getSnapshot().selectionOwner).toBe('journey')

    controller.toggleDeck(d2eDataset.decks[0].id)
    expect(controller.getSnapshot().discoveryFlags.exploredDeck).toBe(true)

    controller.selectEntity(d2eDataset.cards[1].id, false, 'user')
    expect(controller.getSnapshot().discoveryFlags.selectedEntity).toBe(true)

    controller.markConnectionFollowed()
    expect(controller.getSnapshot().discoveryFlags.followedConnection).toBe(true)
  })

  it('preserves authoritative D2-E graph counts and evidence distribution', () => {
    expect(d2eDataset.decks).toHaveLength(8)
    expect(d2eDataset.cards).toHaveLength(60)
    expect(d2eDataset.edges).toHaveLength(83)

    const counts = { verified: 0, proposed: 0, illustrative: 0, rejected: 0 }
    for (const edge of d2eDataset.edges) {
      counts[classifyRelationshipStatus(edge)]++
    }
    expect(counts).toEqual({
      verified: 7,
      proposed: 64,
      illustrative: 12,
      rejected: 0,
    })
  })
})
