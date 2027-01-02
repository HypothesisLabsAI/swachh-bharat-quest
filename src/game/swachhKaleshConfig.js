import { hashString } from '../services/citySearchService'

// Visual city themes & tuning constants for Swachh Kalesh 3D.
// Contributors can customize colors for any city id here; unknown cities get the default theme.

export const RACE_LENGTH_METERS = 1200
export const ROAD_WIDTH = 18
export const LANE_WIDTH = 6
export const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH]

export const DEFAULT_CITY_THEME = {
  roadLabel: 'SWACHH MARG',
  accentColor: 0xff9933, // saffron
  buildingColors: [0xfde68a, 0xfed7aa, 0xfecaca, 0xe9d5ff, 0xbfdbfe],
  treeColor: 0x0f8a4d,
  metroColor: 0x046a38,
  truckBody: 0x046a38,
  truckTrim: 0xff9933,
  rivalAccent: 0xfacc15,
  propStyle: 'gold-pylon',
  weatherMood: 'crisp-morning',
}

export const WEATHER_MOODS = {
  'crisp-morning': {
    badge: '☀️ Crisp',
    dayBg: 0xbae6fd,
    dayFog: 0xe0f2fe,
    dayFogDensity: 0.004,
    hemiIntensity: 1.05,
    dirIntensity: 1.0,
    groundColor: 0x4d7c0f,
    hasRain: false,
  },
  'golden-dusk': {
    badge: '🌅 Dusk',
    dayBg: 0xfdba74,
    dayFog: 0xfed7aa,
    dayFogDensity: 0.0052,
    hemiIntensity: 0.92,
    dirIntensity: 0.95,
    groundColor: 0x713f12,
    hasRain: false,
  },
  'monsoon-mist': {
    badge: '🌧️ Monsoon',
    dayBg: 0x94a3b8,
    dayFog: 0x94a3b8,
    dayFogDensity: 0.0074,
    hemiIntensity: 0.78,
    dirIntensity: 0.68,
    groundColor: 0x365314,
    hasRain: true,
  },
  'coastal-haze': {
    badge: '🌊 Breeze',
    dayBg: 0x7dd3fc,
    dayFog: 0xbae6fd,
    dayFogDensity: 0.0056,
    hemiIntensity: 1.02,
    dirIntensity: 0.92,
    groundColor: 0x3f6212,
    hasRain: false,
  },
}

export const CITY_THEMES = {
  jaipur: {
    roadLabel: 'PINK CITY MARG',
    accentColor: 0xf472b6,
    buildingColors: [0xfbcfe8, 0xfda4af, 0xfed7aa, 0xfde68a],
    treeColor: 0x15803d,
    metroColor: 0xe11d48,
    truckBody: 0xdb2777,
    truckTrim: 0xfbbf24,
    rivalAccent: 0xf472b6,
    propStyle: 'jharokha',
    weatherMood: 'golden-dusk',
  },
  bengaluru: {
    roadLabel: 'HSR SILICON LOOP',
    accentColor: 0xa855f7,
    buildingColors: [0xcbd5e1, 0xddd6fe, 0xbae6fd, 0xfef08a],
    treeColor: 0xf472b6, // iconic pink tabebuia blossom trees!
    metroColor: 0x7e22ce,
    truckBody: 0x046a38,
    truckTrim: 0xfacc15,
    rivalAccent: 0xa855f7,
    propStyle: 'tech-arch',
    weatherMood: 'crisp-morning',
  },
  indore: {
    roadLabel: 'RAJWADA EXPRESS',
    accentColor: 0xeab308,
    buildingColors: [0xfef3c7, 0xfde68a, 0xfed7aa, 0xd1fae5],
    treeColor: 0x046a38,
    metroColor: 0xd97706,
    truckBody: 0x065f46,
    truckTrim: 0xfbbf24,
    rivalAccent: 0x38bdf8,
    propStyle: 'gold-pylon',
    weatherMood: 'crisp-morning',
  },
  varanasi: {
    roadLabel: 'GHAT CORRIDOR',
    accentColor: 0xea580c,
    buildingColors: [0xfdba74, 0xfed7aa, 0xfef08a, 0xfecaca],
    treeColor: 0x15803d,
    metroColor: 0xc2410c,
    truckBody: 0xea580c,
    truckTrim: 0xfef08a,
    rivalAccent: 0xf59e0b,
    propStyle: 'diya',
    weatherMood: 'golden-dusk',
  },
  pune: {
    roadLabel: 'DECCAN RING ROAD',
    accentColor: 0xff9933,
    buildingColors: [0xfed7aa, 0xe2e8f0, 0xbfdbfe, 0xfde68a],
    treeColor: 0x16a34a,
    metroColor: 0x0284c7,
    truckBody: 0x0f8a4d,
    truckTrim: 0xff9933,
    rivalAccent: 0xfb923c,
    propStyle: 'wada-flag',
    weatherMood: 'crisp-morning',
  },
  chennai: {
    roadLabel: 'MARINA COAST ROAD',
    accentColor: 0x0284c7,
    buildingColors: [0xbae6fd, 0xfef3c7, 0xfed7aa, 0xd1fae5],
    treeColor: 0x059669,
    metroColor: 0x0369a1,
    truckBody: 0x0284c7,
    truckTrim: 0xfbbf24,
    rivalAccent: 0xfde047,
    propStyle: 'wave-beacon',
    weatherMood: 'coastal-haze',
  },
  kolkata: {
    roadLabel: 'HOWRAH JOY ROAD',
    accentColor: 0xfacc15,
    buildingColors: [0xfef08a, 0xfecaca, 0xfed7aa, 0xe0e7ff],
    treeColor: 0x15803d,
    metroColor: 0xca8a04,
    truckBody: 0xeab308, // iconic yellow taxi nod!
    truckTrim: 0x1f2937,
    rivalAccent: 0xf87171,
    propStyle: 'tram-wire',
    weatherMood: 'monsoon-mist',
  },
  kochi: {
    roadLabel: 'BACKWATER CAUSEWAY',
    accentColor: 0x10b981,
    buildingColors: [0xd1fae5, 0xbae6fd, 0xfef3c7, 0xfed7aa],
    treeColor: 0x047857,
    metroColor: 0x0891b2,
    truckBody: 0x0d9488,
    truckTrim: 0xfef08a,
    rivalAccent: 0x2dd4bf,
    propStyle: 'lantern',
    weatherMood: 'monsoon-mist',
  },
  mumbai: {
    roadLabel: 'MARINE DRIVE EXPRESS',
    accentColor: 0x38bdf8,
    buildingColors: [0xcbd5e1, 0xbae6fd, 0xfde68a, 0xfed7aa],
    treeColor: 0x047857,
    metroColor: 0x0284c7,
    truckBody: 0x1e3a8a,
    truckTrim: 0xfacc15,
    rivalAccent: 0x38bdf8,
    propStyle: 'wave-beacon',
    weatherMood: 'monsoon-mist',
  },
  delhi: {
    roadLabel: 'KARTAVYA BOULEVARD',
    accentColor: 0xf59e0b,
    buildingColors: [0xfed7aa, 0xfecaca, 0xfde68a, 0xe2e8f0],
    treeColor: 0x15803d,
    metroColor: 0xb91c1c,
    truckBody: 0x15803d,
    truckTrim: 0xff9933,
    rivalAccent: 0xfbbf24,
    propStyle: 'gold-pylon',
    weatherMood: 'golden-dusk',
  },
  hyderabad: {
    roadLabel: 'CHARMINAR RING',
    accentColor: 0x14b8a6,
    buildingColors: [0xfde68a, 0xddd6fe, 0xfed7aa, 0xbae6fd],
    treeColor: 0x0f8a4d,
    metroColor: 0x0284c7,
    truckBody: 0x0f766e,
    truckTrim: 0xfef08a,
    rivalAccent: 0x2dd4bf,
    propStyle: 'jharokha',
    weatherMood: 'golden-dusk',
  },
  lucknow: {
    roadLabel: 'GOMTI HERITAGE WAY',
    accentColor: 0xfb923c,
    buildingColors: [0xfef3c7, 0xfbcfe8, 0xfed7aa, 0xfde68a],
    treeColor: 0x15803d,
    metroColor: 0xbe123c,
    truckBody: 0x9f1239,
    truckTrim: 0xfbbf24,
    rivalAccent: 0xfb923c,
    propStyle: 'diya',
    weatherMood: 'golden-dusk',
  },
  surat: {
    roadLabel: 'TAPI DIAMOND WAY',
    accentColor: 0x22d3ee,
    buildingColors: [0xd1fae5, 0xbae6fd, 0xfef3c7, 0xe0e7ff],
    treeColor: 0x046a38,
    metroColor: 0x0d9488,
    truckBody: 0x046a38,
    truckTrim: 0x38bdf8,
    rivalAccent: 0x22d3ee,
    propStyle: 'gold-pylon',
    weatherMood: 'coastal-haze',
  },
  bhopal: {
    roadLabel: 'UPPER LAKE MARG',
    accentColor: 0x10b981,
    buildingColors: [0xd1fae5, 0xfef08a, 0xbae6fd, 0xfed7aa],
    treeColor: 0x166534,
    metroColor: 0x059669,
    truckBody: 0x047857,
    truckTrim: 0xfbbf24,
    rivalAccent: 0x34d399,
    propStyle: 'lantern',
    weatherMood: 'crisp-morning',
  },
  ahmedabad: {
    roadLabel: 'SABARMATI RIVER LOOP',
    accentColor: 0xea580c,
    buildingColors: [0xfed7aa, 0xfde68a, 0xfecaca, 0xd1fae5],
    treeColor: 0x15803d,
    metroColor: 0x0284c7,
    truckBody: 0xd97706,
    truckTrim: 0xfef08a,
    rivalAccent: 0xfb923c,
    propStyle: 'wada-flag',
    weatherMood: 'golden-dusk',
  },
  chandigarh: {
    roadLabel: 'SUKHNA BOULEVARD',
    accentColor: 0x8b5cf6,
    buildingColors: [0xe2e8f0, 0xd1fae5, 0xbae6fd, 0xfef08a],
    treeColor: 0x15803d,
    metroColor: 0x4f46e5,
    truckBody: 0x0f8a4d,
    truckTrim: 0xe2e8f0,
    rivalAccent: 0x8b5cf6,
    propStyle: 'tech-arch',
    weatherMood: 'crisp-morning',
  },
}

export function getCityTheme(cityId = '') {
  if (CITY_THEMES[cityId]) return CITY_THEMES[cityId]

  // Deterministic procedural theme for ANY user-searched Indian city!
  const palettes = Object.values(CITY_THEMES)
  const hash = hashString(cityId)
  const picked = palettes[hash % palettes.length] || DEFAULT_CITY_THEME
  const roadNames = ['SWACHH MARG', 'HERITAGE LOOP', 'GANDHI ROAD', 'STATION AVENUE', 'LAKE CORRIDOR']
  return {
    ...picked,
    roadLabel: roadNames[(hash >>> 3) % roadNames.length],
  }
}

export const KALESH_SHOP_LABELS = [
  'CHAI TAPRI',
  'AUTO STAND',
  'SWACHH HQ',
  'SABZI MANDI',
  'PAAN PALACE',
  'METRO GATE',
  'DOSA POINT',
  'DHABA 24x7',
]

export const KALESH_PICKUP_LEGEND = [
  { id: 'bag', icon: '🗑️', label: 'Kachra Bag', effect: '+Score & Combo', ring: 'emerald' },
  { id: 'chai', icon: '☕', label: 'Garam Chai', effect: '+55% Turbo Speed', ring: 'amber' },
  { id: 'chappal', icon: '🩴', label: 'E-Challan Ammo', effect: 'SPACE: Throw at Bot!', ring: 'sky' },
  { id: 'nimbu', icon: '🍋', label: 'Nimbu Mirchi', effect: 'TRAP: Inverts Steer!', ring: 'red' },
  { id: 'pichkari', icon: '🫗', label: 'Pichkari Splat', effect: 'TRAP: Splashes Screen!', ring: 'red' },
]

// Shared Three.js disposal helper — frees InstancedMesh VBOs, geometries, materials & CanvasTextures once.
export function disposeThreeTree(root) {
  if (!root) return
  const seenGeos = new Set()
  const seenMats = new Set()
  const seenMaps = new Set()
  root.traverse((obj) => {
    if (obj.isInstancedMesh) {
      obj.dispose()
    }
    if (obj.geometry && !seenGeos.has(obj.geometry)) {
      seenGeos.add(obj.geometry)
      obj.geometry.dispose()
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) {
        if (m.map && !seenMaps.has(m.map)) {
          seenMaps.add(m.map)
          m.map.dispose()
        }
        if (m.emissiveMap && !seenMaps.has(m.emissiveMap)) {
          seenMaps.add(m.emissiveMap)
          m.emissiveMap.dispose()
        }
        if (!seenMats.has(m)) {
          seenMats.add(m)
          m.dispose()
        }
      }
    }
  })
}
