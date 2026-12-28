// Clear "How to Play" instructions for every mode inside the unified Arcade Window.
const INSTRUCTIONS = {
  hub: {
    title: 'How to Play — Mera Shehar 3D',
    goal: 'Clean all 6 zones across 50 hard levels to watch smog, murky water, and garbage vanish!',
    controls: [
      'Click any glowing 3D beacon (or zone button below) to launch that zone’s game.',
      'Red pulsing beacons mean a Dirt Hurdle hit (spawns every 45s in Hub & every 3rd non-perfect game) — clearing one grants +75 Bounty XP + 100 Citizen Pts!',
      'Clean dirty zones fast to earn XP, Stars, Mayor Ranks, and climb City Rankings!',
    ],
  },
  kalesh: {
    title: 'How to Play — Galli Race 3D',
    goal: 'Beat the red litter-buggy to the 1200m finish line while collecting bags & firing ₹500 E-Challans!',
    controls: [
      'Desktop: A / D or ← / → steer (SHIFT drifts), W / S speed, SPACE throws E-Challan, H honks VIP cows, P pauses, R restarts.',
      'Mobile: Use the ◀ ▶ ⚡ Drift 🛑 Brake 🩴 Fire 📯 Horn touch bar below the road.',
      'Pickups & Traps: ☕ Garam Chai (+55% speed), 🩴 +2 E-Challan ammo, 🍋 Nimbu Mirchi (inverts steer!), 🫗 Pichkari Splat (blocks view!).',
      'Watch yellow (Autos) & white (Cows) icons on the bottom-right GPS radar!',
    ],
  },
  traffic: {
    title: 'How to Play — Batti Tod Mat',
    goal: 'Reach 100% route progress in 30s while obeying every traffic light and fining litterers!',
    controls: [
      'Hold DRIVE (or W / ↑) on GREEN; release on RED before the zebra line (0.25s grace window!). Press P to pause.',
      'Clean RED stops earn +30 Civic Bonus; jumping RED costs -40 pts, stalls the van, and 3 violations suspend your patrol (0 XP)!',
      'Press H or tap 📯 Horn during RED lights to salute crossing VIP cows (+20 pts), and tap red violator icons for ₹500 E-Challans!',
    ],
  },
  landmark: {
    title: 'How to Play — Chappal & Challan',
    goal: 'Protect your city’s heritage landmark for 25s with your rotating Chappal & Water-Cannon Turret!',
    controls: [
      'Click or tap directly on animated litter-bugs & the mid-round Plastic King Boss (3 HP) to fire your turret (P pauses).',
      'Direct hits build combos up to x8 and stamp ₹500 E-Challans; missing steps combo down by -2.',
      'You have 3 Shields (🛡️🛡️🛡️) — if 3 litter-bugs reach the landmark, the round ends immediately (zero-hit rounds earn 0 XP)!',
    ],
  },
  kachra: {
    title: 'How to Play — Gaadiwala Aaya!',
    goal: 'Sort falling household bags in a 22s shift before they spill on the street!',
    controls: [
      'Tap a bin button (or press 1 / 2 / 3), OR steer the truck with A / D / ← / → + SPACE / ENTER. Tap any falling bag to target it first!',
      '🟢 Key 1 / Wet Waste: Peels, tea leaves, food, flowers. 🔵 Key 2 / Dry Waste: Pouches, cardboard, cans, bottles. 🔴 Key 3 / Hazardous: Batteries, meds, e-waste, glass.',
      'Build combos up to x8! Spilling a bag on the street costs -15 pts and resets your combo.',
    ],
  },
  nala: {
    title: 'How to Play — Nala Safai Rush',
    goal: 'Keep all 4 storm drains left of the 40% dashed Clear Line when the 20s monsoon ends!',
    controls: [
      'Monsoon rain refills every drain in real time — don’t let drains overflow at 95%+ or Street Flood Damage hits 100%!',
      'Rapidly CLICK / TAP drains to suction-blast blockage (-28%) and lower Street Flood (-3%).',
      'Prioritize Critical / Overflowing drains first to stop waterlogging.',
    ],
  },
  dilemma: {
    title: 'How to Play — Swachh Tamasha',
    goal: 'Outsmart 5 shuffled desi mohalla excuses from an 18-scene deck inside 30 seconds!',
    controls: [
      'Pick the real Swachh Survekshan action over mohalla jugaad across 3 shuffled choices.',
      'Each right answer awards +100 pts, Civic Sense, and funny host commentary!',
    ],
  },
}

function GameInstructions({ activeGame, onClose }) {
  const info = INSTRUCTIONS[activeGame] || INSTRUCTIONS.hub

  return (
    <div className="border-b-[3px] border-ink bg-amber-100 px-4 py-3 text-xs text-ink">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-black uppercase tracking-wide text-emerald-india">
            ❓ {info.title}
          </p>
          <p className="mt-0.5 font-bold text-ink/90">
            Goal: <span className="font-semibold">{info.goal}</span>
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4 font-semibold text-ink/80">
            {info.controls.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 cursor-pointer rounded-lg border-2 border-ink bg-white px-2.5 py-1 text-[11px] font-black hover:bg-cream"
        >
          Got it ×
        </button>
      </div>
    </div>
  )
}

export default GameInstructions
