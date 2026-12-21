# COSMORA D2-E — Seven Priority Relationship Reviews

All seven decisions remain **`Pending`**. Original edge records in `data/d2_d/edges.json` are unchanged.

## `edge-m87-eht` — **Pending**
- **Source → Target**: `ent-m87-star` (M87*) → `ent-eht` (Event Horizon Telescope)
- **Relationship Type**: `observed_by`
- **Why It Matters**: Anchors the first direct visual evidence of a supermassive black hole shadow.
- **Supporting Source**: `src-eht-m87-2019` (https://eventhorizontelescope.org/blog/first-ever-image-of-a-black-hole-published-by-the-event-horizon-telescope-collaboration)
- **Specific Supporting Claim**: The Event Horizon Telescope imaged the shadow of M87* (first released in 2019).
- **Direction Check**: Correct (`M87*` observed by `Event Horizon Telescope`).
- **Scientific Caveat**: Image captures glowing plasma around the shadow, not the event horizon itself.
- **Recommendation**: **Approve**

## `edge-trappist1e-host` — **Pending**
- **Source → Target**: `ent-trappist-1e` (TRAPPIST-1e) → `ent-trappist-1` (TRAPPIST-1)
- **Relationship Type**: `orbits`
- **Why It Matters**: Connects a habitable-zone exoplanet directly to its red dwarf host system.
- **Supporting Source**: `src-nasa-exoplanet-archive` (https://exoplanetarchive.ipac.caltech.edu/)
- **Specific Supporting Claim**: TRAPPIST-1 e orbits the ultracool red dwarf star TRAPPIST-1.
- **Direction Check**: Correct (`TRAPPIST-1e` orbits `TRAPPIST-1`).
- **Scientific Caveat**: Parameters follow `ps` `default_flag = 1` (`Agol et al. 2021`).
- **Recommendation**: **Approve**

## `edge-proximab-host` — **Pending**
- **Source → Target**: `ent-proxima-b` (Proxima Centauri b) → `ent-proxima-centauri` (Proxima Centauri)
- **Relationship Type**: `orbits`
- **Why It Matters**: Links the nearest known exoplanet to the nearest star beyond the Sun.
- **Supporting Source**: `src-nasa-exoplanet-archive` (https://exoplanetarchive.ipac.caltech.edu/)
- **Specific Supporting Claim**: Proxima Centauri b orbits the red dwarf star Proxima Centauri.
- **Direction Check**: Correct (`Proxima Centauri b` orbits `Proxima Centauri`).
- **Scientific Caveat**: Non-transiting RV planet; radius remains qualified/unresolved (`null` in `ps_default`).
- **Recommendation**: **Approve**

## `edge-titan-saturn` — **Pending**
- **Source → Target**: `ent-titan` (Titan) → `ent-saturn` (Saturn)
- **Relationship Type**: `orbits`
- **Why It Matters**: Establishes the orbital architecture of Saturn's largest moon.
- **Supporting Source**: `src-nasa-voyager` (https://science.nasa.gov/mission/voyager/)
- **Specific Supporting Claim**: Titan is the largest natural satellite orbiting Saturn.
- **Direction Check**: Correct (`Titan` orbits `Saturn`).
- **Scientific Caveat**: Source is Voyager mission page; optional upgrade to NASA Science Titan page (`src-nasa-titan`).
- **Recommendation**: **Approve**

## `edge-europa-jupiter` — **Pending**
- **Source → Target**: `ent-europa` (Europa) → `ent-jupiter` (Jupiter)
- **Relationship Type**: `orbits`
- **Why It Matters**: Establishes Jupiter's Galilean ocean-world system for outer Solar System journeys.
- **Supporting Source**: `src-nasa-europa` (https://science.nasa.gov/jupiter/moons/europa/)
- **Specific Supporting Claim**: Europa is a Galilean moon orbiting Jupiter.
- **Direction Check**: Correct (`Europa` orbits `Jupiter`).
- **Scientific Caveat**: Subsurface ocean remains strongly inferred, not directly sampled.
- **Recommendation**: **Approve**

## `edge-enceladus-saturn` — **Pending**
- **Source → Target**: `ent-enceladus` (Enceladus) → `ent-saturn` (Saturn)
- **Relationship Type**: `orbits`
- **Why It Matters**: Links Saturn to a cryovolcanic ocean world directly sampled by Cassini.
- **Supporting Source**: `src-nasa-enceladus` (https://science.nasa.gov/saturn/moons/enceladus/)
- **Specific Supporting Claim**: Enceladus orbits Saturn within the E ring region.
- **Direction Check**: Correct (`Enceladus` orbits `Saturn`).
- **Scientific Caveat**: None for orbital relationship itself.
- **Recommendation**: **Approve**

## `edge-gw150914-ligo` — **Pending**
- **Source → Target**: `ent-gw150914` (GW150914 Black Hole Merger) → `ent-ligo` (LIGO)
- **Relationship Type**: `observed_by`
- **Why It Matters**: Connects the first direct gravitational-wave detection to its observatory.
- **Supporting Source**: `src-ligo-gw` (https://www.ligo.caltech.edu/page/what-are-gw)
- **Specific Supporting Claim**: LIGO observed GW150914 on September 14, 2015.
- **Direction Check**: Correct (`GW150914 Black Hole Merger` observed by `LIGO`).
- **Scientific Caveat**: Co-detected with Virgo in later runs; GW150914 itself was LIGO Hanford + Livingston.
- **Recommendation**: **Approve**
