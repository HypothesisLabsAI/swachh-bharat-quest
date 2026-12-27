// Clear "How to Play" instructions for every mode inside the unified Arcade Window.
const INSTRUCTIONS = {
  hub: {
    title: 'How to Play — Mera Shehar 3D',
    goal: 'Clean all 6 zones across 50 hard levels to watch smog, murky water, and garbage vanish!',
    controls: [
      'Click any glowing 3D beacon (or zone button below) to launch that zone’s game.',
      'Red pulsing beacons mean an automatic Dirt Hurdle just struck that zone.',
      'Clean dirty zones fast to earn XP, Stars, and climb the City Rankings!',
    ],
  },
  kalesh: {
    title: 'How to Play — Galli Race 3D',
    goal: 'Beat the red litter-buggy to the 1200m finish line while collecting bags & firing ₹500 E-Challans!',
    controls: [
      'A / D or ← / → : Steer across 3 lanes (hold SHIFT to drift sharper!).',
      'W / S or ↑ / ↓ : Speed up / brake.',
      'SPACE : Throw an E-Challan / Hawai Chappal at the rival buggy (+150 pts!).',
      'H : Honk to move VIP Road Cows out of your lane (+40 pts!).',
      'Grab ☕ Garam Chai (Turbo) & 🗑️ Bags; dodge 🍋 Nimbu Mirchi (inverts steer!) & 🫗 Pichkari Splat!',
    ],
  },
  traffic: {
    title: 'How to Play — Batti Tod Mat',
    goal: 'Reach 100% route progress in 30s while obeying every traffic light and fining litterers!',
    controls: [
      'Hold DRIVE button (or W / ↑) when the signal is GREEN.',
      'Release & STOP before the zebra line when the signal turns RED (jumping costs -40 pts!).',
      'Click/tap red violator icons (wrong-side scooters, window-litterers) to stamp E-Challans!',
    ],
  },
  landmark: {
    title: 'How to Play — Chappal & Challan',
    goal: 'Protect your city’s heritage landmark for 25s before incoming litter-bugs break all 3 shields!',
    controls: [
      'Move mouse / finger and CLICK / TAP directly on falling plastic bags & litter-bugs.',
      'Every direct hit fires a Water Cannon blast and builds your combo multiplier (up to x8!).',
      'Missing lowers your combo back to x1 — aim carefully!',
    ],
  },
  kachra: {
    title: 'How to Play — Gaadiwala Aaya!',
    goal: 'Sort 6 household waste bags into the exact right bin before the 22-second bell ends!',
    controls: [
      '🟢 Wet Waste: Banana peels, tea leaves, vegetable scraps (compostable).',
      '🔵 Dry Waste: Rinsed milk pouches, flattened cardboard (recyclable).',
      '🔴 Hazardous: Used batteries, expired medicines, broken glass (toxic/sharp).',
    ],
  },
  nala: {
    title: 'How to Play — Nala Safai Rush',
    goal: 'Keep all 4 storm drains below 40% blockage when the 20s monsoon timer hits zero!',
    controls: [
      'Monsoon rain refills every drain continuously in real time.',
      'Rapidly CLICK / TAP red or amber drains to blast them down by -28% per click!',
      'Prioritize Critical (75%+) drains first to stop waterlogging.',
    ],
  },
  dilemma: {
    title: 'How to Play — Swachh Tamasha',
    goal: 'Answer 5 real Swachh Survekshan civic scenarios right inside 25 seconds!',
    controls: [
      'Read each real-world scenario quickly and pick the sustainable, citizen-friendly action.',
      'Each right answer awards +100 pts, Civic Sense boost, and XP toward Level 50!',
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
