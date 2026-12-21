import type { GraphIndex, SearchMatch } from './types'

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
}

/**
 * Lightweight subsequence score: returns > 0 if all characters of `needle`
 * appear in order inside `haystack`, rewarding contiguous and early matches.
 */
function subsequenceScore(needle: string, haystack: string): number {
  let ni = 0
  let score = 0
  let streak = 0
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) {
      ni++
      streak++
      score += 1 + streak * 0.5
    } else {
      streak = 0
    }
  }
  return ni === needle.length ? score : 0
}

/**
 * Pure TypeScript fuzzy search over entity titles, slugs, codes, categories,
 * descriptions, and deck names. Zero DOM / browser / network dependencies.
 */
export function fuzzySearchEntities(
  index: GraphIndex,
  rawQuery: string,
  limit = 20,
): SearchMatch[] {
  const query = normalize(rawQuery)
  const matches: SearchMatch[] = []

  for (const id of index.entityIds) {
    const entity = index.entitiesById.get(id)
    if (!entity) continue
    const deck = index.decksById.get(entity.deckId)
    if (!deck) continue

    if (!query) {
      matches.push({
        id: entity.id,
        title: entity.title,
        slug: entity.slug,
        code: entity.code,
        deckId: deck.id,
        deckNumber: deck.number,
        deckTitle: deck.title,
        deckColor: deck.color,
        score: entity.importance,
      })
      continue
    }

    const title = normalize(entity.title)
    const slug = normalize(entity.slug)
    const code = normalize(entity.code)
    const category = normalize(entity.category)
    const deckTitle = normalize(deck.title)
    const summary = normalize(entity.summary)

    let score = 0
    if (title === query) score += 120
    else if (title.startsWith(query)) score += 90
    else if (title.includes(query)) score += 65
    else score += subsequenceScore(query, title) * 1.4

    if (code === query) score += 100
    else if (code.includes(query)) score += 55

    if (slug.includes(query)) score += 45
    if (category.includes(query)) score += 35
    if (deckTitle.includes(query)) score += 30
    if (summary.includes(query)) score += 16

    if (score > 0) {
      matches.push({
        id: entity.id,
        title: entity.title,
        slug: entity.slug,
        code: entity.code,
        deckId: deck.id,
        deckNumber: deck.number,
        deckTitle: deck.title,
        deckColor: deck.color,
        score: score + entity.importance,
      })
    }
  }

  matches.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
  return matches.slice(0, limit)
}
