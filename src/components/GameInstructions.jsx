// Clear "How to Play" instructions for every mode inside the unified Arcade Window.
const INSTRUCTIONS = {
  hub: {
    title: 'How to Play — Mera Shehar 3D',
    goal: 'Clean all 6 zones across 50 hard levels to watch smog, murky water, and garbage vanish!',
    controls: [
      'Click any glowing 3D beacon (or zone button below) to launch that zone’s game.',
      'Red pulsing beacons mean a Dirt Hurdle hit — clearing one grants +75 Bounty XP + 100 Citizen Pts!',
      'Clean dirty zones fast to earn XP, Stars, Mayor Ranks, and climb City Rankings!',
    ],
  },
  kalesh: {
    title: 'How to Play — Galli Race 3D',
    goal: 'Beat the red litter-buggy to the 1200m finish line while collecting bags & firing ₹500 E-Challans!',
    controls: [
      'Desktop: A / D or ← / → steer (SHIFT drifts), W / S speed, SPACE throws E-Challan, H honks VIP cows.',
      'Mobile: Use the ◀ ▶ 🩴 Fire 📯 Horn touch bar below the road.',
      'E-Challan shots stun the rival buggy (+150) OR clear traffic Autos ahead (+60)!',
      'Watch yellow (Autos) & white (Cows) icons on the bottom-right GPS radar!',
    ],
  },
  traffic: {
    title: 'How to Play — Batti Tod Mat',
    goal: 'Reach 100% route progress in 30s while obeying every traffic light and fining litterers!',
    controls: [
      'Hold DRIVE (or W / ↑) on GREEN; release on RED before the zebra line (0.25s grace window!).',
      'Press H or tap 📯 Horn during RED lights to salute & escort crossing VIP cows (+20 pts).',
      'Tap red violator icons (wrong-side scooters, window-litterers) directly to stamp ₹500 E-Challans!',
    ],
  },
  landmark: {
    title: 'How to Play — Chappal & Challan',
    goal: 'Protect your city’s heritage landmark for 25s with flying 🩴 Chappals & Water Cannons!',
    controls: [
      'Click or tap directly on falling plastic bags & litter-bugs to fire your landmark turret.',
      'Direct hits score combo points up to x8 and stamp ₹500 E-Challans!',
      'Missing only steps down your combo (-2) instead of wiping it — zero-hit rounds earn 0 XP.',
    ],
  },
  kachra: {
    title: 'How to Play — Gaadiwala Aaya!',
    goal: 'Steer the rolling Kachra Gaadi to catch & sort falling bags before they hit the street!',
    controls: [
      '🟢 Key 1 / Wet Waste: Banana peels, tea leaves, kitchen scraps.',
      '🔵 Key 2 / Dry Waste: Rinsed milk pouches, clean cardboard.',
      '🔴 Key 3 / Hazardous: Used batteries, expired medicines, broken glass.',
    ],
  },
  nala: {
    title: 'How to Play — Nala Safai Rush',
    goal: 'Keep all 4 storm drains left of the 40% dashed Clear Line when the 20s monsoon ends!',
    controls: [
      'Monsoon rain refills every drain in real time — watch the rising flood meter.',
      'Rapidly CLICK / TAP drains to suction-blast blockage down by -28% per tap.',
      'Prioritize Critical (75%+) drains first to stop waterlogging.',
    ],
  },
  dilemma: {
    title: 'How to Play — Swachh Tamasha',
    goal: 'Outsmart 5 classic desi mohalla excuses on the Nukkad Natak stage inside 30 seconds!',
    controls: [
      'Pick the real Swachh Survekshan action over mohalla jugaad across 3 realistic choices.',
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
