"""COSMORA D2-B — Controlled Corpus Expansion Builder (60 Total Curated Entities).

Builds an isolated 60-entity snapshot in `data/d2_b/` (preserving all 20 D2-A
benchmark records untouched in `data/d2_pilot/` and leaving `data/generated/`
completely unmodified) and generates all 5 required reports in `data/reports/d2_b/`.
"""

from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .adapters.exoplanet_archive import ExoplanetArchiveAdapter
from .adapters.nasa_images import NasaImagesAdapter
from .cli import load_curation, validate_directory, write_json
from .config import PipelineConfig
from .models import (
    CardRecord,
    EdgeRecord,
    FactRecord,
    ImageManifestRecord,
    SourceRecord,
)
from .normalization.facts import make_fact

# Additional authoritative institutional sources for D2-B.
D2B_EXTRA_SOURCES: list[SourceRecord] = [
    SourceRecord(id="src-nasa-black-holes", title="Black Holes — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/universe/black-holes/", sourceType="agency"),
    SourceRecord(id="src-nasa-stars", title="Stars — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/universe/stars/", sourceType="agency"),
    SourceRecord(id="src-nasa-galaxies", title="Galaxies — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/universe/galaxies/", sourceType="agency"),
    SourceRecord(id="src-nasa-solar-system", title="Solar System Exploration — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/solar-system/", sourceType="agency"),
    SourceRecord(id="src-nasa-jwst", title="James Webb Space Telescope — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/mission/webb/", sourceType="agency"),
    SourceRecord(id="src-nasa-hubble", title="Hubble Space Telescope — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/mission/hubble/", sourceType="agency"),
    SourceRecord(id="src-nasa-cassini", title="Cassini–Huygens — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/mission/cassini/", sourceType="agency"),
    SourceRecord(id="src-nasa-cmb", title="Cosmic Microwave Background — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/mission/wmap/cosmic-microwave-background/", sourceType="agency"),
    SourceRecord(id="src-nasa-dark-matter", title="Dark Matter — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/universe/dark-matter/", sourceType="agency"),
    SourceRecord(id="src-nasa-pluto", title="Pluto — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/dwarf-planets/pluto/", sourceType="agency"),
    SourceRecord(id="src-nasa-europa", title="Europa — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/jupiter/moons/europa/", sourceType="agency"),
    SourceRecord(id="src-nasa-enceladus", title="Enceladus — NASA Science", publisher="NASA Science", url="https://science.nasa.gov/saturn/moons/enceladus/", sourceType="agency"),
    SourceRecord(id="src-newton-1687", title="Philosophiæ Naturalis Principia Mathematica (1687)", publisher="Royal Society / Isaac Newton", url="https://science.nasa.gov/solar-system/orbits-and-keplers-laws/", sourceType="publication", publishedAt="1687"),
]

# 40 new curated entities matching exact deck targets (8+8+12+8+8+6+6+4 = 60).
NEW_40: list[dict[str, Any]] = [
    # 01 Black Holes (+6 -> 8)
    {"cid": "cosmora:black-hole/cygnus-x-1", "id": "ent-cygnus-x-1", "code": "BH–003", "type": "astronomical_object", "src": ["src-nasa-black-holes"], "imp": 0.86, "hook": "A landmark stellar-mass black hole in a bright binary.", "desc": "Cygnus X-1 is a galactic X-ray source in the constellation Cygnus and one of the earliest widely accepted stellar-mass black hole candidates.", "q": "Cygnus X-1"},
    {"cid": "cosmora:black-hole/ton-618", "id": "ent-ton-618", "code": "BH–004", "type": "astronomical_object", "src": ["src-nasa-black-holes"], "imp": 0.82, "hook": "A distant quasar powered by an ultramassive black hole.", "desc": "TON 618 is a hyperluminous quasar observed billions of light-years away, hosting one of the most massive black holes inferred from spectral emission lines.", "q": "quasar black hole"},
    {"cid": "cosmora:black-hole/gw150914-remnant", "id": "ent-gw150914", "code": "BH–005", "type": "phenomenon", "src": ["src-ligo-gw"], "imp": 0.92, "hook": "The first black hole merger heard in spacetime.", "desc": "GW150914 was the first direct detection of gravitational waves, produced by two coalescing stellar-mass black holes and observed by LIGO in September 2015.", "q": "GW150914"},
    {"cid": "cosmora:black-hole/event-horizon", "id": "ent-event-horizon", "code": "BH–006", "type": "physical_concept", "src": ["src-nasa-black-holes"], "imp": 0.9, "hook": "The causal boundary of no return.", "desc": "An event horizon is the spacetime boundary surrounding a black hole beyond which no signal or light can escape to an outside observer.", "procedural": True},
    {"cid": "cosmora:black-hole/accretion-disk", "id": "ent-accretion-disk", "code": "BH–007", "type": "astronomical_structure", "src": ["src-nasa-black-holes"], "imp": 0.84, "hook": "Superheated gas spiraling toward extreme gravity.", "desc": "An accretion disk is a rotating structure of gas and dust spiraling inward toward a compact object, radiating intensely from friction and magnetic heating.", "q": "accretion disk"},
    {"cid": "cosmora:black-hole/hawking-radiation", "id": "ent-hawking-radiation", "code": "BH–008", "type": "physical_concept", "src": ["src-nasa-black-holes"], "imp": 0.85, "hook": "Where quantum fields meet the edge of a black hole.", "desc": "Hawking radiation is the theoretically predicted thermal radiation emitted near black hole event horizons due to quantum effects in curved spacetime.", "procedural": True},

    # 02 Stars (+5 -> 8)
    {"cid": "cosmora:star/betelgeuse", "id": "ent-betelgeuse", "code": "ST–003", "type": "astronomical_object", "src": ["src-nasa-stars"], "imp": 0.84, "hook": "An aging red supergiant nearing its explosive finale.", "desc": "Betelgeuse is a luminous red supergiant in Orion, illustrating the late evolutionary stage of a massive star prior to core-collapse supernova.", "q": "Betelgeuse"},
    {"cid": "cosmora:star/sirius-a", "id": "ent-sirius-a", "code": "ST–004", "type": "astronomical_object", "src": ["src-nasa-stars"], "imp": 0.8, "hook": "The brightest star in Earth's night sky.", "desc": "Sirius A is a bright A-type main-sequence star paired with the nearby white dwarf companion Sirius B in the Canis Major system.", "q": "Sirius"},
    {"cid": "cosmora:star/sirius-b", "id": "ent-sirius-b", "code": "ST–005", "type": "astronomical_object", "src": ["src-nasa-stars"], "imp": 0.78, "hook": "A dense white dwarf remnant beside Sirius A.", "desc": "Sirius B is one of the closest known white dwarfs, the compact Earth-sized remnant left behind after a Sun-like star exhausted its nuclear fuel.", "q": "Sirius B"},
    {"cid": "cosmora:star/vega", "id": "ent-vega", "code": "ST–006", "type": "astronomical_object", "src": ["src-nasa-stars"], "imp": 0.76, "hook": "A rapidly spinning star that calibrated astronomy.", "desc": "Vega is a bright, nearby A-type main-sequence star in Lyra historically used as the baseline reference for astronomical magnitude scales.", "q": "Vega star"},
    {"cid": "cosmora:star/crab-pulsar", "id": "ent-crab-pulsar", "code": "ST–007", "type": "astronomical_object", "src": ["src-nasa-stars"], "imp": 0.84, "hook": "A rapidly rotating neutron star inside the Crab Nebula.", "desc": "The Crab Pulsar is the young neutron star remnant of the supernova recorded in 1054 CE, sweeping beams of radiation across space dozens of times per second.", "q": "Crab Pulsar"},

    # 03 Exoplanets (+7 -> 12; all enriched live from NASA Exoplanet Archive!)
    {"cid": "cosmora:exoplanet/kepler-452b", "id": "ent-kepler-452b", "code": "EX–005", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "Kepler-452 b", "imp": 0.8, "hook": "A super-Earth orbiting a Sun-like star.", "desc": "Kepler-452b is a transiting super-Earth discovered by the Kepler mission orbiting inside the habitable zone of a G-type star.", "q": "Kepler-452b"},
    {"cid": "cosmora:exoplanet/kepler-22b", "id": "ent-kepler-22b", "code": "EX–006", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "Kepler-22 b", "imp": 0.78, "hook": "An early Kepler habitable-zone benchmark world.", "desc": "Kepler-22b was the first confirmed transiting planet found by Kepler inside the habitable zone of a Sun-like star.", "q": "Kepler-22b"},
    {"cid": "cosmora:exoplanet/kepler-16b", "id": "ent-kepler-16b", "code": "EX–007", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "Kepler-16 b", "imp": 0.82, "hook": "A real world orbiting two suns.", "desc": "Kepler-16b is the first confirmed transiting circumbinary planet, orbiting a pair of mutually eclipsing stars.", "q": "Kepler-16b"},
    {"cid": "cosmora:exoplanet/hd-189733b", "id": "ent-hd-189733b", "code": "EX–008", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "HD 189733 b", "imp": 0.8, "hook": "A hot Jupiter studied for its silicate-haze atmosphere.", "desc": "HD 189733 b is a closely orbiting gas giant extensively characterized using transmission and emission spectroscopy.", "q": "HD 189733 b"},
    {"cid": "cosmora:exoplanet/hd-209458b", "id": "ent-hd-209458b", "code": "EX–009", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "HD 209458 b", "imp": 0.82, "hook": "The first exoplanet observed transiting its host star.", "desc": "HD 209458 b pioneered exoplanet transit photometry and early atmospheric detection of escaping hydrogen and sodium.", "q": "HD 209458 b"},
    {"cid": "cosmora:exoplanet/55-cancri-e", "id": "ent-55-cancri-e", "code": "EX–010", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "55 Cnc e", "imp": 0.8, "hook": "An ultra-short-period super-Earth baked by its star.", "desc": "55 Cancri e orbits extraordinarily close to its host star in less than a day, making it a benchmark for extreme rocky-world atmospheres.", "q": "55 Cancri e"},
    {"cid": "cosmora:exoplanet/k2-18b", "id": "ent-k2-18b", "code": "EX–011", "type": "astronomical_object", "src": ["src-nasa-exoplanet-archive"], "exo": "K2-18 b", "imp": 0.84, "hook": "A temperate sub-Neptune probed by JWST.", "desc": "K2-18 b is a sub-Neptune orbiting in its red dwarf star's habitable zone, actively investigated through infrared transmission spectroscopy.", "q": "K2-18 b"},

    # 04 Galaxies & Nebulae (+5 -> 8)
    {"cid": "cosmora:galaxy/triangulum", "id": "ent-triangulum", "code": "GX–003", "type": "astronomical_structure", "src": ["src-nasa-galaxies"], "imp": 0.78, "hook": "The third-largest spiral in the Local Group.", "desc": "The Triangulum Galaxy (M33) is a face-on spiral galaxy in the Local Group known for active star formation.", "q": "Triangulum Galaxy"},
    {"cid": "cosmora:galaxy/large-magellanic-cloud", "id": "ent-lmc", "code": "GX–004", "type": "astronomical_structure", "src": ["src-nasa-galaxies"], "imp": 0.84, "hook": "The Milky Way's brightest satellite galaxy.", "desc": "The Large Magellanic Cloud is a dwarf satellite galaxy orbiting the Milky Way and home to vigorous star-forming regions like the Tarantula Nebula.", "q": "Large Magellanic Cloud"},
    {"cid": "cosmora:galaxy/whirlpool", "id": "ent-whirlpool", "code": "GX–005", "type": "astronomical_structure", "src": ["src-nasa-galaxies"], "imp": 0.82, "hook": "A classic grand-design spiral galaxy.", "desc": "The Whirlpool Galaxy (M51) displays prominent spiral arms sculpted by gravitational interaction with its smaller companion galaxy.", "q": "Whirlpool Galaxy"},
    {"cid": "cosmora:nebula/orion", "id": "ent-orion-nebula", "code": "NB–001", "type": "astronomical_structure", "src": ["src-nasa-hubble"], "imp": 0.88, "hook": "A bright stellar nursery visible to the naked eye.", "desc": "The Orion Nebula (M42) is the nearest massive star-forming region to Earth, extensively mapped by Hubble and JWST.", "q": "Orion Nebula"},
    {"cid": "cosmora:nebula/crab", "id": "ent-crab-nebula", "code": "NB–002", "type": "astronomical_structure", "src": ["src-nasa-hubble"], "imp": 0.86, "hook": "The expanding remnant of a supernova seen in 1054.", "desc": "The Crab Nebula (M1) is a supernova remnant energized by the central Crab Pulsar, observed across the entire electromagnetic spectrum.", "q": "Crab Nebula"},

    # 05 Moons & Planetary Systems (+6 -> 8)
    {"cid": "cosmora:planet/jupiter", "id": "ent-jupiter", "code": "PS–005", "type": "astronomical_object", "src": ["src-nasa-solar-system"], "imp": 0.9, "hook": "The largest planet in our Solar System.", "desc": "Jupiter is a gas giant whose immense mass shapes orbital dynamics throughout the Solar System and anchors the Galilean moon system.", "q": "Jupiter"},
    {"cid": "cosmora:planet/mars", "id": "ent-mars", "code": "PS–004", "type": "astronomical_object", "src": ["src-nasa-solar-system"], "imp": 0.9, "hook": "A cold desert world preserving ancient river valleys.", "desc": "Mars is a terrestrial planet studied by orbiters and rovers for evidence of past liquid water and habitability.", "q": "Mars"},
    {"cid": "cosmora:planet/earth", "id": "ent-earth", "code": "PS–003", "type": "astronomical_object", "src": ["src-nasa-solar-system"], "imp": 0.94, "hook": "Our benchmark rocky ocean world.", "desc": "Earth is the densest planet in the Solar System and the only known world hosting liquid surface oceans and life.", "q": "Earth from space"},
    {"cid": "cosmora:moon/europa", "id": "ent-europa", "code": "MN–002", "type": "astronomical_object", "src": ["src-nasa-europa"], "imp": 0.86, "hook": "An icy moon hiding a global subsurface ocean.", "desc": "Europa is a Galilean moon of Jupiter whose fractured water-ice crust is thought to conceal a deep saltwater ocean heated by tidal flexing.", "q": "Europa Jupiter moon"},
    {"cid": "cosmora:moon/enceladus", "id": "ent-enceladus", "code": "MN–003", "type": "astronomical_object", "src": ["src-nasa-enceladus"], "imp": 0.86, "hook": "A small moon spraying icy ocean plumes into space.", "desc": "Enceladus is a moon of Saturn whose south-polar cryovolcanic jets vent water vapor and organic molecules sampled directly by Cassini.", "q": "Enceladus plumes"},
    {"cid": "cosmora:dwarf-planet/pluto", "id": "ent-pluto", "code": "DP–001", "type": "astronomical_object", "src": ["src-nasa-pluto"], "imp": 0.82, "hook": "An icy Kuiper Belt world revealed by New Horizons.", "desc": "Pluto is a dwarf planet in the Kuiper Belt with nitrogen glaciers, water-ice mountains, and a thin tenuous atmosphere.", "q": "Pluto New Horizons"},

    # 06 Cosmic Phenomena (+5 -> 6)
    {"cid": "cosmora:phenomenon/cosmic-microwave-background", "id": "ent-cmb", "code": "CP–001", "type": "phenomenon", "src": ["src-nasa-cmb"], "imp": 0.94, "hook": "The faint thermal afterglow of the early universe.", "desc": "The Cosmic Microwave Background is relic radiation released roughly 380,000 years after the Big Bang as the universe cooled and became transparent.", "q": "Cosmic Microwave Background"},
    {"cid": "cosmora:phenomenon/gravitational-lensing", "id": "ent-grav-lensing", "code": "CP–002", "type": "phenomenon", "src": ["src-nasa-hubble"], "imp": 0.88, "hook": "Gravity bending distant starlight into cosmic arcs.", "desc": "Gravitational lensing occurs when foreground mass curves spacetime, magnifying and distorting light from galaxies behind it as predicted by general relativity.", "q": "gravitational lensing"},
    {"cid": "cosmora:phenomenon/supernova", "id": "ent-supernova", "code": "CP–003", "type": "phenomenon", "src": ["src-nasa-stars"], "imp": 0.9, "hook": "The explosive death that seeds new worlds.", "desc": "A supernova is the cataclysmic explosion of a star, scattering heavy elements across interstellar space and leaving behind neutron stars or black holes.", "q": "supernova remnant"},
    {"cid": "cosmora:phenomenon/kilonova", "id": "ent-kilonova", "code": "CP–004", "type": "phenomenon", "src": ["src-ligo-gw"], "imp": 0.84, "hook": "The luminous aftermath of colliding neutron stars.", "desc": "A kilonova is an electromagnetic transient powered by radioactive decay of heavy elements synthesized during a binary neutron star merger.", "procedural": True},
    {"cid": "cosmora:phenomenon/dark-matter", "id": "ent-dark-matter", "code": "CP–006", "type": "physical_concept", "src": ["src-nasa-dark-matter"], "imp": 0.92, "hook": "Unseen mass holding galaxies together.", "desc": "Dark matter is a non-luminous form of matter inferred from galaxy rotation curves, gravitational lensing, and large-scale cosmic structure.", "procedural": True},

    # 07 Space Missions (+4 -> 6)
    {"cid": "cosmora:mission/jwst", "id": "ent-jwst", "code": "MS–001", "type": "instrument", "src": ["src-nasa-jwst"], "imp": 0.96, "hook": "An infrared eye peering back toward the first galaxies.", "desc": "The James Webb Space Telescope observes the universe in infrared light from Sun–Earth L2, characterizing early galaxies, nebulae, and exoplanet atmospheres.", "q": "James Webb Space Telescope"},
    {"cid": "cosmora:mission/hubble", "id": "ent-hubble", "code": "MS–002", "type": "instrument", "src": ["src-nasa-hubble"], "imp": 0.95, "hook": "Three decades of iconic views from low Earth orbit.", "desc": "The Hubble Space Telescope has transformed astronomy in optical, ultraviolet, and near-infrared light since launching in 1990.", "q": "Hubble Space Telescope"},
    {"cid": "cosmora:mission/cassini-huygens", "id": "ent-cassini", "code": "MS–003", "type": "mission", "src": ["src-nasa-cassini"], "imp": 0.88, "hook": "Thirteen years orbiting Saturn and landing on Titan.", "desc": "Cassini–Huygens studied Saturn, its rings, Enceladus plumes, and deployed the Huygens probe onto Titan's surface.", "q": "Cassini spacecraft Saturn"},
    {"cid": "cosmora:mission/ligo", "id": "ent-ligo", "code": "OB–001", "type": "instrument", "src": ["src-ligo-gw"], "imp": 0.92, "hook": "Twin laser interferometers tuned to spacetime ripples.", "desc": "LIGO uses kilometer-scale laser interferometers to detect minute distortions in spacetime caused by passing gravitational waves.", "q": "LIGO interferometer"},

    # 08 Physicists & Laws (+2 -> 4)
    {"cid": "cosmora:physicist/isaac-newton", "id": "ent-newton", "code": "PH–003", "type": "person", "src": ["src-newton-1687"], "imp": 0.92, "hook": "The thinker who unified falling apples and orbiting moons.", "desc": "Isaac Newton formulated the laws of motion and universal gravitation in 1687, establishing classical celestial mechanics.", "procedural": True},
    {"cid": "cosmora:law/universal-gravitation", "id": "ent-newton-gravity", "code": "PH–004", "type": "scientific_law", "src": ["src-newton-1687"], "imp": 0.9, "hook": "Every mass attracts every other across space.", "desc": "Newton's law of universal gravitation describes gravity as an inverse-square force proportional to the product of two masses.", "procedural": True},
]

# New cross-deck & intra-deck proposed relationships (all kept verificationStatus="needs_review" / proposed).
NEW_EDGES_SPEC: list[tuple[str, str, str, str, str, str, str]] = [
    ("edge-cygx1-eh", "ent-cygnus-x-1", "ent-event-horizon", "associated_with", "Cygnus X-1 is a stellar-mass black hole bounded by an event horizon.", "src-nasa-black-holes", "theoretical"),
    ("edge-cygx1-acc", "ent-cygnus-x-1", "ent-accretion-disk", "associated_with", "X-ray emission from Cygnus X-1 arises from its hot accretion disk.", "src-nasa-black-holes", "direct_observation"),
    ("edge-ton618-acc", "ent-ton-618", "ent-accretion-disk", "powered_by", "Quasars like TON 618 shine via luminous accretion disks around supermassive black holes.", "src-nasa-black-holes", "published_research"),
    ("edge-m87-acc", "ent-m87-star", "ent-accretion-disk", "associated_with", "EHT imaged heated plasma in the accretion flow surrounding M87*.", "src-eht-m87-2019", "direct_observation"),
    ("edge-sgra-eh", "ent-sgr-a", "ent-event-horizon", "associated_with", "EHT probes spacetime directly outside the event horizon of Sagittarius A*.", "src-eht", "direct_observation"),
    ("edge-eh-hawking", "ent-event-horizon", "ent-hawking-radiation", "associated_with", "Hawking radiation is predicted to originate near black hole event horizons.", "src-nasa-black-holes", "theoretical"),
    ("edge-hawking-gr", "ent-hawking-radiation", "ent-general-relativity", "associated_with", "Hawking radiation combines quantum fields with general relativity's curved spacetime.", "src-nasa-black-holes", "theoretical"),
    ("edge-gw150914-gw", "ent-gw150914", "ent-grav-waves", "associated_with", "GW150914 was the first directly detected gravitational-wave signal.", "src-ligo-gw", "direct_observation"),
    ("edge-gw150914-ligo", "ent-gw150914", "ent-ligo", "observed_by", "LIGO observed GW150914 on September 14, 2015.", "src-ligo-gw", "direct_observation"),
    ("edge-ligo-gw", "ent-ligo", "ent-grav-waves", "observed_by", "LIGO is designed specifically to detect gravitational waves.", "src-ligo-gw", "direct_observation"),
    ("edge-ligo-kilonova", "ent-kilonova", "ent-ligo", "observed_by", "Gravitational waves from neutron star mergers accompany kilonova events.", "src-ligo-gw", "direct_observation"),
    ("edge-kilonova-ns", "ent-kilonova", "ent-neutron-stars", "powered_by", "Merging neutron stars power kilonova explosions.", "src-ligo-gw", "published_research"),
    ("edge-kilonova-gw", "ent-kilonova", "ent-grav-waves", "associated_with", "Neutron star mergers emit both gravitational waves and kilonova light.", "src-ligo-gw", "direct_observation"),
    ("edge-sn-ns", "ent-supernova", "ent-neutron-stars", "associated_with", "Core-collapse supernovae can leave behind neutron stars.", "src-nasa-stars", "published_research"),
    ("edge-sn-crab", "ent-crab-nebula", "ent-supernova", "associated_with", "The Crab Nebula is the expanding remnant of a supernova recorded in 1054 CE.", "src-nasa-hubble", "historical"),
    ("edge-crab-pulsar-nebula", "ent-crab-pulsar", "ent-crab-nebula", "located_in", "The Crab Pulsar sits at the heart of and powers the Crab Nebula.", "src-nasa-stars", "direct_observation"),
    ("edge-crab-pulsar-ns", "ent-crab-pulsar", "ent-neutron-stars", "part_of", "The Crab Pulsar is a rapidly spinning neutron star.", "src-nasa-stars", "direct_observation"),
    ("edge-betelgeuse-sn", "ent-betelgeuse", "ent-supernova", "associated_with", "Betelgeuse is a red supergiant expected to end its life as a core-collapse supernova.", "src-nasa-stars", "theoretical"),
    ("edge-sirius-pair", "ent-sirius-b", "ent-sirius-a", "orbits", "Sirius B is the white dwarf companion orbiting Sirius A.", "src-nasa-stars", "direct_observation"),
    ("edge-betelgeuse-mw", "ent-betelgeuse", "ent-milky-way", "located_in", "Betelgeuse resides in the Milky Way galaxy.", "src-nasa-stars", "direct_observation"),
    ("edge-sirius-mw", "ent-sirius-a", "ent-milky-way", "located_in", "Sirius A is a nearby star inside the Milky Way.", "src-nasa-stars", "direct_observation"),
    ("edge-vega-mw", "ent-vega", "ent-milky-way", "located_in", "Vega lies in the Milky Way galaxy about 25 light-years away.", "src-nasa-stars", "direct_observation"),
    ("edge-andromeda-mw", "ent-andromeda", "ent-milky-way", "associated_with", "Andromeda and the Milky Way are the two largest spirals of the Local Group.", "src-nasa-andromeda", "direct_observation"),
    ("edge-triangulum-andromeda", "ent-triangulum", "ent-andromeda", "associated_with", "Triangulum is a nearby Local Group spiral galaxy associated with Andromeda.", "src-nasa-galaxies", "direct_observation"),
    ("edge-lmc-mw", "ent-lmc", "ent-milky-way", "orbits", "The Large Magellanic Cloud is a satellite galaxy orbiting the Milky Way.", "src-nasa-galaxies", "direct_observation"),
    ("edge-orion-mw", "ent-orion-nebula", "ent-milky-way", "located_in", "The Orion Nebula is a star-forming cloud inside the Milky Way.", "src-nasa-hubble", "direct_observation"),
    ("edge-orion-hubble", "ent-orion-nebula", "ent-hubble", "observed_by", "Hubble has extensively imaged young stars and disks in the Orion Nebula.", "src-nasa-hubble", "direct_observation"),
    ("edge-pillars-jwst", "ent-pillars", "ent-jwst", "observed_by", "JWST imaged the Pillars of Creation in near- and mid-infrared light.", "src-nasa-jwst", "direct_observation"),
    ("edge-pillars-hubble", "ent-pillars", "ent-hubble", "observed_by", "Hubble captured the iconic visible-light views of the Pillars of Creation.", "src-esa-pillars", "direct_observation"),
    ("edge-orion-jwst", "ent-orion-nebula", "ent-jwst", "observed_by", "JWST mapped infrared structures inside the Orion Nebula.", "src-nasa-jwst", "direct_observation"),
    ("edge-whirlpool-hubble", "ent-whirlpool", "ent-hubble", "observed_by", "Hubble captured detailed visible-light structure of the Whirlpool Galaxy.", "src-nasa-hubble", "direct_observation"),
    ("edge-k218b-jwst", "ent-k2-18b", "ent-jwst", "observed_by", "JWST observed the atmosphere of K2-18 b via infrared transmission spectroscopy.", "src-nasa-jwst", "direct_observation"),
    ("edge-hd189733b-hubble", "ent-hd-189733b", "ent-hubble", "observed_by", "Hubble characterized atmospheric scattering on HD 189733 b.", "src-nasa-hubble", "direct_observation"),
    ("edge-hd209458b-hubble", "ent-hd-209458b", "ent-hubble", "observed_by", "Hubble performed pioneering atmospheric transit spectroscopy of HD 209458 b.", "src-nasa-hubble", "direct_observation"),
    ("edge-55cnce-jwst", "ent-55-cancri-e", "ent-jwst", "observed_by", "JWST studied thermal emission from the rocky planet 55 Cancri e.", "src-nasa-jwst", "direct_observation"),
    ("edge-k452b-mw", "ent-kepler-452b", "ent-milky-way", "located_in", "Kepler-452b orbits a star in the Milky Way galaxy.", "src-nasa-exoplanet-archive", "published_research"),
    ("edge-k22b-mw", "ent-kepler-22b", "ent-milky-way", "located_in", "Kepler-22b orbits a Sun-like star in the Milky Way.", "src-nasa-exoplanet-archive", "published_research"),
    ("edge-k16b-mw", "ent-kepler-16b", "ent-milky-way", "located_in", "Kepler-16b orbits a binary star system in the Milky Way.", "src-nasa-exoplanet-archive", "published_research"),
    ("edge-k186f-mw", "ent-kepler-186f", "ent-milky-way", "located_in", "Kepler-186f orbits a red dwarf star in the Milky Way.", "src-nasa-exoplanet-archive", "published_research"),
    ("edge-51pegb-mw", "ent-51-peg-b", "ent-milky-way", "located_in", "51 Pegasi b orbits a Sun-like star inside the Milky Way.", "src-nasa-exoplanet-archive", "published_research"),
    ("edge-earth-sun", "ent-earth", "ent-sun", "orbits", "Earth orbits the Sun at roughly 1 AU.", "src-nasa-solar-system", "direct_observation"),
    ("edge-mars-sun", "ent-mars", "ent-sun", "orbits", "Mars is the fourth planet orbiting the Sun.", "src-nasa-solar-system", "direct_observation"),
    ("edge-jupiter-sun", "ent-jupiter", "ent-sun", "orbits", "Jupiter is the largest planet orbiting the Sun.", "src-nasa-solar-system", "direct_observation"),
    ("edge-saturn-sun", "ent-saturn", "ent-sun", "orbits", "Saturn is the sixth planet orbiting the Sun.", "src-nasa-solar-system", "direct_observation"),
    ("edge-pluto-sun", "ent-pluto", "ent-sun", "orbits", "Pluto orbits the Sun within the Kuiper Belt.", "src-nasa-pluto", "direct_observation"),
    ("edge-europa-jupiter", "ent-europa", "ent-jupiter", "orbits", "Europa is a Galilean moon orbiting Jupiter.", "src-nasa-europa", "direct_observation"),
    ("edge-enceladus-saturn", "ent-enceladus", "ent-saturn", "orbits", "Enceladus orbits Saturn within the E ring region.", "src-nasa-enceladus", "direct_observation"),
    ("edge-jupiter-voyager", "ent-jupiter", "ent-voyager-1", "observed_by", "Voyager 1 flew past Jupiter in 1979 before heading to Saturn.", "src-nasa-voyager", "historical"),
    ("edge-europa-voyager", "ent-europa", "ent-voyager-1", "observed_by", "Voyager 1 imaged Europa's fractured icy surface in 1979.", "src-nasa-europa", "historical"),
    ("edge-cassini-saturn", "ent-cassini", "ent-saturn", "observed_by", "Cassini orbited Saturn from 2004 to 2017.", "src-nasa-cassini", "historical"),
    ("edge-cassini-titan", "ent-cassini", "ent-titan", "observed_by", "Cassini–Huygens deployed the Huygens lander to Titan's surface.", "src-nasa-cassini", "historical"),
    ("edge-cassini-enceladus", "ent-cassini", "ent-enceladus", "observed_by", "Cassini flew through Enceladus's south-polar water plumes.", "src-nasa-enceladus", "direct_observation"),
    ("edge-cmb-jwst", "ent-cmb", "ent-jwst", "associated_with", "JWST studies early galaxies formed after the epoch of the CMB.", "src-nasa-cmb", "published_research"),
    ("edge-lensing-gr", "ent-grav-lensing", "ent-general-relativity", "predicted_by", "General relativity predicts that mass curves spacetime and deflects light.", "src-nasa-hubble", "theoretical"),
    ("edge-lensing-dm", "ent-grav-lensing", "ent-dark-matter", "associated_with", "Gravitational lensing maps invisible dark matter distributions in galaxy clusters.", "src-nasa-dark-matter", "direct_observation"),
    ("edge-lensing-hubble", "ent-grav-lensing", "ent-hubble", "observed_by", "Hubble captured crisp gravitationally lensed arcs of distant galaxies.", "src-nasa-hubble", "direct_observation"),
    ("edge-dm-mw", "ent-dark-matter", "ent-milky-way", "associated_with", "Dark matter halos surround galaxies including the Milky Way.", "src-nasa-dark-matter", "published_research"),
    ("edge-dm-andromeda", "ent-dark-matter", "ent-andromeda", "associated_with", "Galaxy rotation measurements of Andromeda provide evidence for dark matter.", "src-nasa-dark-matter", "published_research"),
    ("edge-newton-law", "ent-newton-gravity", "ent-newton", "discovered_by", "Isaac Newton formulated the law of universal gravitation in 1687.", "src-newton-1687", "historical"),
    ("edge-newton-gr", "ent-newton-gravity", "ent-general-relativity", "explained_by", "General relativity generalizes Newtonian gravitation in strong fields and high speeds.", "src-einstein-1915", "theoretical"),
    ("edge-earth-newton", "ent-earth", "ent-newton-gravity", "associated_with", "Newton's law of universal gravitation governs planetary and lunar orbits.", "src-newton-1687", "theoretical"),
    ("edge-jupiter-newton", "ent-jupiter", "ent-newton-gravity", "associated_with", "Classical orbital mechanics governs Jupiter's motion and moon resonances.", "src-newton-1687", "theoretical"),
    ("edge-einstein-gr-lensing", "ent-einstein", "ent-grav-lensing", "predicted_by", "Einstein's general relativity predicted gravitational deflection of starlight.", "src-einstein-1915", "theoretical"),
    ("edge-gr-eh", "ent-event-horizon", "ent-general-relativity", "predicted_by", "Event horizons emerge as exact causal boundaries in general relativity.", "src-einstein-1915", "theoretical"),
    ("edge-sgra-dm", "ent-sgr-a", "ent-event-horizon", "associated_with", "Sagittarius A* anchors the gravitational center of the Milky Way.", "src-eht", "direct_observation"),
    ("edge-mars-earth", "ent-mars", "ent-earth", "associated_with", "Mars and Earth are neighboring terrestrial planets in the inner Solar System.", "src-nasa-solar-system", "direct_observation"),
    ("edge-pluto-saturn", "ent-pluto", "ent-saturn", "associated_with", "Both Pluto and Saturn represent distinct outer Solar System architectural zones.", "src-nasa-pluto", "curated_context"),
    ("edge-enceladus-europa", "ent-enceladus", "ent-europa", "associated_with", "Both Enceladus and Europa are icy ocean-world candidates in the outer Solar System.", "src-nasa-europa", "published_research"),
]


def main() -> int:
    config = PipelineConfig(request_timeout_s=15.0, max_retries=1, dataset_version="1.0.0-d2b")
    decks, reg_entities, _ = load_curation(config)
    reg_by_id = {e.id: e for e in reg_entities}

    # Load preserved D2-A benchmark (never mutated!)
    d2a_dir = config.data_dir / "d2_pilot"
    d2a_cards = [CardRecord(**c) for c in json.loads((d2a_dir / "cards.json").read_text(encoding="utf-8"))]
    d2a_edges = [EdgeRecord(**e) for e in json.loads((d2a_dir / "edges.json").read_text(encoding="utf-8"))]
    d2a_sources = [SourceRecord(**s) for s in json.loads((d2a_dir / "sources.json").read_text(encoding="utf-8"))]
    d2a_images = [ImageManifestRecord(**i) for i in json.loads((d2a_dir / "image_manifest.json").read_text(encoding="utf-8"))]

    # Combine sources (deduplicated by id).
    sources_map = {s.id: s for s in d2a_sources}
    for s in D2B_EXTRA_SOURCES:
        sources_map.setdefault(s.id, s)
    sources = list(sources_map.values())

    exo = ExoplanetArchiveAdapter(config)
    nasa = NasaImagesAdapter(config)
    now = datetime.now(timezone.utc).isoformat()

    cards = list(d2a_cards)
    images = list(d2a_images)
    exo_ok = 0
    exo_total = 0
    nasa_ok = 0
    nasa_total = 0

    for item in NEW_40:
        cid = item["cid"]
        reg = reg_by_id[cid]
        source_ids = list(item["src"])
        external_ids: dict[str, str] = {}
        facts: list[FactRecord] = [
            make_fact(
                "summary",
                item["hook"],
                source_id="src-cosmora-editorial",
                original_source_field="editorial.d2b",
                fact_kind="editorial_description",
                verification_status="needs_review",
            )
        ]

        # Live NASA Exoplanet Archive enrichment using PERMANENT default_flag = 1 rule!
        if "exo" in item:
            exo_total += 1
            try:
                ps_row = exo.fetch_planet(item["exo"], table="ps", use_cache=True)
                if ps_row:
                    exo_ok += 1
                    external_ids["nasa_exoplanet_archive"] = str(ps_row.get("pl_name", item["exo"]))
                    facts.extend(exo.normalize_facts(ps_row, "src-nasa-exoplanet-archive", table="ps"))
            except Exception as exc:
                print(f"[Exoplanet] {item['exo']} failed: {exc}", flush=True)

        # Live NASA Images API lookup (or procedural emblem for concepts/laws).
        if item.get("procedural"):
            images.append(
                ImageManifestRecord(
                    entityId=cid,
                    category="procedural_emblem",
                    localPath=f"procedural://cosmora/{cid.split('/', 1)[1]}",
                    sourceTitle=f"COSMORA Procedural Emblem — {reg.name}",
                    creator="COSMORA",
                    licenseId="procedural-cosmora",
                    attributionText=f"Procedural COSMORA emblem for {reg.name} (not scientific photography).",
                    width=512,
                    height=512,
                    verificationStatus="needs_review",
                    artworkStatus="procedural",
                    reviewNote="Assigned procedural emblem per D2-A3 policy (concept/law/no cleared photo).",
                )
            )
        else:
            nasa_total += 1
            try:
                hits = nasa.search_images(item["q"], page_size=1, use_cache=True)
                if hits:
                    nasa_ok += 1
                    hit = hits[0]
                    images.append(
                        ImageManifestRecord(
                            entityId=cid,
                            category="nasa_institutional",
                            localPath="public/cosmos/galaxy.webp",
                            originalSourceUrl=hit.get("itemUrl"),
                            sourceTitle=hit.get("title") or reg.name,
                            creator=hit.get("extractedCredit") or hit.get("creator"),
                            copyrightHolder=hit.get("copyrightNotice"),
                            licenseId="review-required",
                            attributionText=(
                                f"Credit: {hit['extractedCredit']}"
                                if hit.get("extractedCredit")
                                else f"Source: {hit.get('creator') or 'NASA'} ({hit.get('nasaId')})"
                            ),
                            retrievedAt=now,
                            width=506,
                            height=506,
                            verificationStatus="needs_review",
                            artworkStatus="needs_review",
                            reviewNote="Pending human relevance and rights review (never bulk-approved).",
                        )
                    )
                else:
                    images.append(
                        ImageManifestRecord(
                            entityId=cid,
                            category="procedural_emblem",
                            localPath=f"procedural://cosmora/{cid.split('/', 1)[1]}",
                            sourceTitle=f"COSMORA Procedural Emblem — {reg.name}",
                            creator="COSMORA",
                            licenseId="procedural-cosmora",
                            attributionText=f"Procedural COSMORA emblem for {reg.name} (no NASA Images result).",
                            width=512,
                            height=512,
                            verificationStatus="needs_review",
                            artworkStatus="procedural",
                            reviewNote="Fallback procedural emblem because NASA Images search returned 0 results.",
                        )
                    )
            except Exception:
                images.append(
                    ImageManifestRecord(
                        entityId=cid,
                        category="procedural_emblem",
                        localPath=f"procedural://cosmora/{cid.split('/', 1)[1]}",
                        sourceTitle=f"COSMORA Procedural Emblem — {reg.name}",
                        creator="COSMORA",
                        licenseId="procedural-cosmora",
                        attributionText=f"Procedural COSMORA emblem for {reg.name} (API lookup failed).",
                        width=512,
                        height=512,
                        verificationStatus="needs_review",
                        artworkStatus="procedural",
                    )
                )

        cards.append(
            CardRecord(
                id=item["id"],
                canonicalId=cid,
                slug=cid.split("/", 1)[1],
                title=reg.name,
                code=item["code"],
                category=reg.category,
                deckId=reg.deckId,
                description=item["desc"],
                summary=item["hook"],
                importance=item["imp"],
                sourceIds=source_ids,
                externalIds=external_ids,
                facts=facts,
                curationStatus="proposed",
                verificationStatus="needs_review",
                entityType=item["type"],
            )
        )

    # Combine D2-A edges (10 illustrative + 7 proposed) + new D2-B proposed edges (deduplicated).
    edges = list(d2a_edges)
    seen_edge_ids = {e.id for e in edges}
    seen_triples = {(e.source, e.target, e.relationship) for e in edges}
    card_cid_by_id = {c.id: c.canonicalId for c in cards}

    for eid, src, tgt, rel, desc, sid, ev in NEW_EDGES_SPEC:
        if eid in seen_edge_ids or (src, tgt, rel) in seen_triples:
            continue
        if src not in card_cid_by_id or tgt not in card_cid_by_id:
            continue
        seen_edge_ids.add(eid)
        seen_triples.add((src, tgt, rel))
        edges.append(
            EdgeRecord(
                id=eid,
                source=src,
                target=tgt,
                canonicalSourceId=card_cid_by_id[src],
                canonicalTargetId=card_cid_by_id[tgt],
                relationship=rel,
                description=desc,
                sourceIds=[sid],
                isIllustrative=(ev == "curated_context"),
                evidenceType=ev,  # type: ignore[arg-type]
                verificationStatus="needs_review",
            )
        )

    out_dir = config.data_dir / "d2_b"
    rep_dir = config.reports_dir / "d2_b"
    out_dir.mkdir(parents=True, exist_ok=True)
    rep_dir.mkdir(parents=True, exist_ok=True)

    write_json(out_dir / "cards.json", [c.model_dump() for c in cards])
    write_json(out_dir / "edges.json", [e.model_dump() for e in edges])
    write_json(out_dir / "sources.json", [s.model_dump() for s in sources])
    write_json(out_dir / "image_manifest.json", [i.model_dump() for i in images])

    # Run explicit validator against data/d2_b.
    issues, counts = validate_directory(config, out_dir)

    deck_counts = Counter(c.deckId for c in cards)
    art_counts = Counter(i.artworkStatus for i in images)
    rel_illustrative = sum(1 for e in edges if e.isIllustrative)
    rel_proposed = sum(1 for e in edges if not e.isIllustrative and e.verificationStatus != "verified")
    rel_verified = sum(1 for e in edges if e.verificationStatus == "verified")
    type_counts = Counter(c.entityType for c in cards)

    manifest = {
        "datasetVersion": config.dataset_version,
        "generatedAt": now,
        "isPrototype": True,
        "entityCount": len(cards),
        "verifiedEntityCount": sum(1 for c in cards if c.verificationStatus == "verified"),
        "needsReviewEntityCount": sum(1 for c in cards if c.verificationStatus == "needs_review"),
        "deckCounts": dict(deck_counts),
        "entityTypeCounts": dict(type_counts),
        "sourceCount": len(sources),
        "entitiesWithSources": sum(1 for c in cards if c.sourceIds),
        "exoplanetArchiveEnriched": f"{exo_ok}/{exo_total}",
        "nasaImagesEnriched": f"{nasa_ok}/{nasa_total}",
        "relationshipCount": len(edges),
        "relationshipStatusCounts": {
            "illustrative": rel_illustrative,
            "proposed": rel_proposed,
            "verified": rel_verified,
        },
        "artworkCount": len(images),
        "artworkStatusCounts": dict(art_counts),
        "validationStatus": "passed" if not issues else "failed",
        "validationIssues": issues,
    }
    write_json(out_dir / "manifest.json", manifest)

    # Generate all 5 required D2-B reports.
    plan_lines = [
        "# COSMORA D2-B — Curation Plan (60 Entities)",
        "",
        "| Deck | Title | Actual Count |",
        "| --- | --- | ---: |",
    ]
    for d in decks:
        plan_lines.append(f"| `{d.number}` | {d.title} | {deck_counts[d.id]} |")
    plan_lines.append(f"| **Total** | | **{len(cards)}** |")
    (rep_dir / "d2b_curation_plan.md").write_text("\n".join(plan_lines) + "\n", encoding="utf-8")

    (rep_dir / "d2b_source_coverage.md").write_text(
        "\n".join([
            "# COSMORA D2-B — Source Coverage Report",
            "",
            f"- Entities with authoritative `sourceIds`: **{manifest['entitiesWithSources']} / {len(cards)}**",
            f"- Total sources in manifest: **{len(sources)}**",
            f"- New exoplanets enriched live (`ps` with `default_flag = 1`): **{exo_ok} / {exo_total}**",
            f"- New entities queried via NASA Images API: **{nasa_ok} / {nasa_total}**",
            "- SIMBAD / Wikidata: not blocking expansion (upstream status documented in D1.2)",
            "",
        ]),
        encoding="utf-8",
    )

    (rep_dir / "d2b_relationship_audit.md").write_text(
        "\n".join([
            "# COSMORA D2-B — Relationship Audit",
            "",
            f"- Total edges: **{len(edges)}**",
            f"- `illustrative`: **{rel_illustrative}**",
            f"- `proposed`: **{rel_proposed}**",
            f"- `verified`: **{rel_verified}** (none auto-promoted)",
            "",
        ]),
        encoding="utf-8",
    )

    (rep_dir / "d2b_artwork_audit.md").write_text(
        "\n".join([
            "# COSMORA D2-B — Artwork Audit",
            "",
            f"- Total artwork records: **{len(images)}**",
            f"- `approved`: **{art_counts.get('approved', 0)}** (preserved from D2-A owner sign-off only)",
            f"- `needs_review`: **{art_counts.get('needs_review', 0)}**",
            f"- `rejected`: **{art_counts.get('rejected', 0)}**",
            f"- `procedural`: **{art_counts.get('procedural', 0)}**",
            "",
        ]),
        encoding="utf-8",
    )

    (rep_dir / "d2b_acceptance_report.md").write_text(
        "\n".join([
            "# COSMORA D2-B — Acceptance Report",
            "",
            f"- Dataset directory: `data/d2_b/` (isolated; `data/generated/` untouched)",
            f"- Entities: **{len(cards)}** (`verified`: 0, `needs_review`: {len(cards)})",
            f"- Edges: **{len(edges)}** (`illustrative`: {rel_illustrative}, `proposed`: {rel_proposed}, `verified`: 0)",
            f"- Sources: **{len(sources)}** ({manifest['entitiesWithSources']}/{len(cards)} entities covered)",
            f"- Artwork: **{len(images)}** ({art_counts.get('approved', 0)} approved, {art_counts.get('needs_review', 0)} needs_review, {art_counts.get('rejected', 0)} rejected, {art_counts.get('procedural', 0)} procedural)",
            f"- Explicit validator (`validate --dir data/d2_b`): **{'PASSED' if not issues else 'FAILED'}** ({len(issues)} issues)",
            f"- D2-C started: **No**",
            "",
        ]),
        encoding="utf-8",
    )

    print(f"D2-B built: {len(cards)} cards, {len(edges)} edges, {len(sources)} sources, {len(images)} images")
    print(f"Exoplanet (default_flag=1): {exo_ok}/{exo_total} | NASA Images: {nasa_ok}/{nasa_total} | Issues: {len(issues)}")
    for i in issues:
        print(f"  [ISSUE] {i}")
    return 1 if issues else 0


if __name__ == "__main__":
    sys.exit(main())
