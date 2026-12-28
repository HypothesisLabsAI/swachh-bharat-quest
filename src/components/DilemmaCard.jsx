import { useEffect, useRef, useState } from 'react'
import { playChallanStamp, playFail, playSuccess } from '../services/soundEngine'

const CIVIC_SCENARIOS = [
  {
    q: 'Sharma Uncle puts kitchen peels inside a Dry Blue Bin saying "Plastic pouch ke andar hi toh hai!" What’s the real Swachh fix?',
    options: [
      { label: 'Teach him "Har Din 2 Bin" — empty wet peels out of the pouch into Green Bin', ok: true },
      { label: 'Spray room freshener on the blue bin and close the lid fast', ok: false },
      { label: 'Throw the pouch over the boundary wall before 7 AM gaadi arrives', ok: false },
    ],
    goodQuip: 'Sharma Uncle switched to 2 bins — chai tapri claps! 👏',
    badQuip: 'Arey! Plastic lock makes organic waste rot in landfills, not compost!',
  },
  {
    q: 'Your cousin drops dead AA batteries & expired cough syrup into the wet kitchen dustbin. What do you do?',
    options: [
      { label: 'Bag separately for the Red/Black Domestic Hazardous slot', ok: true },
      { label: 'Wash the batteries once so they become recyclable Dry Waste', ok: false },
      { label: 'Crush them under wet peels so compost microbes eat them', ok: false },
    ],
    goodQuip: 'Toxins stopped before hitting groundwater! Hero move! 🔋',
    badQuip: 'Heavy metals + old syrups ruin an entire compost batch!',
  },
  {
    q: 'Colony RWA plans a 300-plate Sunday Bhandara. Which zero-waste plan saves the street cleanest?',
    options: [
      { label: 'Steel thalis + banana/leaf plates + dedicated wet-waste drum', ok: true },
      { label: 'Hand out shiny multi-layer thermocol plates so they look neat', ok: false },
      { label: 'Burn all leftover plates in the park corner at midnight', ok: false },
    ],
    goodQuip: 'Bhandara rocked with ZERO single-use plastic trash! 🍛✨',
    badQuip: 'Thermocol & burning plastic triggers toxic smoke + ₹5,000 NGT fine!',
  },
  {
    q: 'Monsoon clouds roll in tonight and the Bazaar Nala grille is jammed with chips wrappers. Fastest ward move?',
    options: [
      { label: 'Mechanized drain desilting + mesh traps + fine serial littering shops', ok: true },
      { label: 'Put a "Rain Please Wait" poster and repaint the curb yellow', ok: false },
      { label: 'Send Safaimitras inside bare-handed to rush before 6 PM', ok: false },
    ],
    goodQuip: 'Zero waterlogging + 100% Safaimitra PPE safety! 🫡',
    badQuip: 'Unsafe manual entry or cosmetic paint floods the market within 20 mins!',
  },
  {
    q: 'What actually kept Indore #1 in Swachh Survekshan year after year (not just truck paint)?',
    options: [
      { label: '100% door-to-door segregated collection + strict citizen habit + composting', ok: true },
      { label: 'Hidden giant trucks dumping mixed waste 40 km outside town', ok: false },
      { label: 'Bribing judges with poha-jalebi every inspection morning', ok: false },
    ],
    goodQuip: 'Indore mastery unlocked — 100% segregation FTW! 🏆',
    badQuip: 'Secretly dumping outside the city only shifts garbage mountains!',
  },
  {
    q: 'Your neighbor sweeps dry fallen leaves into a pile and lights a match at 7 AM. How should you intervene?',
    options: [
      { label: 'Put it out & mulch leaves into a colony compost pit — burning spikes PM2.5!', ok: true },
      { label: 'Add old plastic bags so the leaf fire burns faster', ok: false },
      { label: 'Sweep the ashes into the storm drain before the ward inspector arrives', ok: false },
    ],
    goodQuip: 'Zero smoke + free black gold garden compost! 🌱',
    badQuip: 'Open leaf/plastic burning chokes lungs & clogs storm drains!',
  },
  {
    q: 'A friend spits paan/gutkha stain onto a freshly painted flyover pillar. What’s the civic-first fix?',
    options: [
      { label: 'Call them out firmly, carry a waste pouch, and support spot-fine enforcement', ok: true },
      { label: 'Spit on the opposite pillar so the pattern looks symmetrical', ok: false },
      { label: 'Tape newspaper over the stain and walk away fast', ok: false },
    ],
    goodQuip: 'Mohalla wall stayed spotless — street respect +100! 🎨',
    badQuip: 'Public spitting damages landmarks and spreads disease!',
  },
  {
    q: 'Your family’s 6-year-old charger, tangled earphones, and cracked power bank are lying in a drawer. Best disposal?',
    options: [
      { label: 'Drop at an authorized E-Waste / Municipal RRR collection center', ok: true },
      { label: 'Toss inside the Green Wet Bin so it goes away quickly', ok: false },
      { label: 'Leave it outside the gate hoping stray dogs play with it', ok: false },
    ],
    goodQuip: 'Copper & lithium safely recovered instead of poisoning soil! 🔌',
    badQuip: 'E-waste leaks lead and lithium when dumped with household garbage!',
  },
  {
    q: 'At a crowded railway station, the dustbin near your coach is overflowing. What do real Swachh travelers do?',
    options: [
      { label: 'Hold wrapper in your bag until the next bin or RRR kiosk', ok: true },
      { label: 'Drop it onto the tracks because a train will blow it away', ok: false },
      { label: 'Tuck your wrapper under the waiting-bench seat cleanly', ok: false },
    ],
    goodQuip: 'Carry-your-trash swagger — station master approves! 🚆',
    badQuip: 'Track litter clogs railway drains and attracts rodents!',
  },
  {
    q: 'A sabzi vendor still hands out paper-thin single-use polythene bags (<120 microns). Smartest customer habit?',
    options: [
      { label: 'Bring your own cloth jhola and politely refuse single-use polythene', ok: true },
      { label: 'Ask for 4 extra polythene bags so your tomatoes stay cushioned', ok: false },
      { label: 'Dump the torn polythene into the roadside cattle trough', ok: false },
    ],
    goodQuip: 'Jhola gang wins — cows & drains both saved! 🛍️💚',
    badQuip: 'Stray cattle swallow thin polythene and storm drains jam!',
  },
  {
    q: 'Your colony has 40 flats generating 30 kg of kitchen peels daily. What cuts garbage truck trips in half?',
    options: [
      { label: 'Set up an on-site society aerobic composter or biogas unit for garden manure', ok: true },
      { label: 'Flush kitchen scraps down the kitchen sink pipe with extra water', ok: false },
      { label: 'Double-bag wet waste in black plastic and hide behind the transformer', ok: false },
    ],
    goodQuip: 'Decentralized composting turned waste into society garden gold! 🌻',
    badQuip: 'Flushing food waste chokes sewage lines and breeds black spots!',
  },
  {
    q: 'After a local Ganesh/Durga festival, families ask how to protect the city river during visarjan. Best guide?',
    options: [
      { label: 'Use natural clay eco-idols & municipal artificial immersion tanks + compost garlands', ok: true },
      { label: 'Dump POP idols + plastic decorations straight into the drinking water lake', ok: false },
      { label: 'Pour bleach into the river after immersion to make it look clear', ok: false },
    ],
    goodQuip: 'Clean riverfront + festive devotion in harmony! 🌊🙏',
    badQuip: 'POP paints & plastic garlands suffocate aquatic life!',
  },
  {
    q: 'You spot a municipal Safaimitra cleaning an open drain without gloves, boots, or safety harness. Right citizen action?',
    options: [
      { label: 'Escalate on Swachhata App demanding PPE gear & mechanized suction machines', ok: true },
      { label: 'Tip ₹10 and ask them to work faster before traffic builds', ok: false },
      { label: 'Ignore it because drain cleaning is supposed to be risky', ok: false },
    ],
    goodQuip: 'Dignity & zero manual scavenging — Swachh Survekshan priority #1! 🦺',
    badQuip: 'Safety gear & machines protect Safaimitra lives — never accept unsafe work!',
  },
  {
    q: 'You are renovating a bathroom and have 6 sacks of broken tiles & cement rubble (C&D waste). Where should they go?',
    options: [
      { label: 'Call the municipal C&D (Construction & Demolition) pickup helpline', ok: true },
      { label: 'Dump them beside the park footpath at 2 AM in the dark', ok: false },
      { label: 'Mix rubble into the colony’s daily Green Wet Waste cart', ok: false },
    ],
    goodQuip: 'Rubble recycled into paver blocks instead of blocking sidewalks! 🧱',
    badQuip: 'Dumping rubble creates dust pollution and jams garbage compactors!',
  },
  {
    q: 'Used Band-Aids, sanitary pads, and expired ointment tubes come from home daily. How must they be handed to the Gaadi?',
    options: [
      { label: 'Wrap tightly in newspaper, mark with a red dot, and drop in Domestic Hazardous', ok: true },
      { label: 'Toss loosely into the Blue Dry Bin with newspapers and plastic bottles', ok: false },
      { label: 'Flush everything down the toilet so nobody sees it', ok: false },
    ],
    goodQuip: 'Respectful, safe wrapping keeps waste workers protected! ❤️',
    badQuip: 'Unwrapped sanitary waste contaminates recyclables and blocks sewer pipes!',
  },
  {
    q: 'What does a municipal "RRR Center" (Reduce, Reuse, Recycle) in Swachh Survekshan let citizens do?',
    options: [
      { label: 'Donate clean old clothes, books, toys & e-waste for reuse instead of landfilling', ok: true },
      { label: 'Honk three times at traffic lights for free chai', ok: false },
      { label: 'Burn mixed trash faster inside a giant steel drum', ok: false },
    ],
    goodQuip: 'RRR mastery — one citizen’s extra books become another’s library! 📚',
    badQuip: 'RRR stands for Reduce, Reuse, Recycle — keeping usable goods out of landfills!',
  },
  {
    q: 'A car in front of you rolls down its window and tosses an empty water bottle onto the road. Best response?',
    options: [
      { label: 'Safe horn signal, note plate/report via Swachhata portal, and never litter yourself', ok: true },
      { label: 'Toss your own chips packet out too so you match their energy', ok: false },
      { label: 'Stop your car in the middle of the highway to argue for 20 minutes', ok: false },
    ],
    goodQuip: 'Road discipline + zero road rage! Traffic uncle salutes! 🫡',
    badQuip: 'Copying litterers or blocking traffic makes highways dirtier and unsafe!',
  },
  {
    q: 'Your greasy, cheese-soaked pizza box arrives after Friday movie night. Which bin actually accepts the oily cardboard?',
    options: [
      { label: 'Tear clean lid for Dry Blue Bin; put food-soaked bottom into Wet/Compost Bin', ok: true },
      { label: 'Toss the whole cheese-soaked box into Dry Recycling to ruin paper bales', ok: false },
      { label: 'Throw it onto the neighbor’s terrace because pizza smells nice', ok: false },
    ],
    goodQuip: 'Pro-level segregation! Zero contaminated paper bales! 🍕♻️',
    badQuip: 'Grease ruins clean paper recycling batches — keep dry paper oil-free!',
  },
]

function shuffleArray(list) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function buildShuffledDeck() {
  return shuffleArray(CIVIC_SCENARIOS)
    .slice(0, 5)
    .map((item) => ({
      ...item,
      options: shuffleArray(item.options),
    }))
}

// Hinglish Nukkad Natak Rapid-Fire Civic Show inside the Municipal & School Hub!
function DilemmaCard({ city, onChoose, onReturnHub, lastRoundInfo }) {
  const [phase, setPhase] = useState('intro')
  const [deck, setDeck] = useState(() => buildShuffledDeck())
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [timeLeft, setTimeLeft] = useState(30)
  const [quip, setQuip] = useState(null)
  const [isAdvancing, setIsAdvancing] = useState(false)
  const isAdvancingRef = useRef(false)
  const advanceTimerRef = useRef(null)
  const cbRef = useRef(onChoose)
  cbRef.current = onChoose

  useEffect(() => {
    return () => clearTimeout(advanceTimerRef.current)
  }, [])

  useEffect(() => {
    if (phase !== 'playing') return undefined
    const id = setInterval(() => {
      if (isAdvancingRef.current) return
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1))
    }, 1000)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0 && !isAdvancingRef.current) {
      finish(correct, score)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  function start() {
    clearTimeout(advanceTimerRef.current)
    playChallanStamp()
    setDeck(buildShuffledDeck())
    setIndex(0)
    setScore(0)
    setCorrect(0)
    setTimeLeft(30)
    setQuip(null)
    isAdvancingRef.current = false
    setIsAdvancing(false)
    setPhase('playing')
  }

  function finish(finalCorrect, finalScore) {
    clearTimeout(advanceTimerRef.current)
    isAdvancingRef.current = false
    setIsAdvancing(false)
    setPhase('done')
    cbRef.current?.(city.id, {
      correctCount: finalCorrect,
      total: deck.length,
      score: finalScore,
    })
  }

  function answer(isOk, scenario) {
    if (isAdvancingRef.current) return
    const nextCorrect = isOk ? correct + 1 : correct
    const nextScore = isOk ? score + 100 : score
    if (isOk) {
      playSuccess(nextCorrect)
      setQuip({ ok: true, text: scenario.goodQuip })
    } else {
      playFail()
      setQuip({ ok: false, text: scenario.badQuip })
    }

    setCorrect(nextCorrect)
    setScore(nextScore)
    isAdvancingRef.current = true
    setIsAdvancing(true)

    clearTimeout(advanceTimerRef.current)
    advanceTimerRef.current = setTimeout(() => {
      isAdvancingRef.current = false
      setIsAdvancing(false)
      if (index + 1 >= deck.length) {
        finish(nextCorrect, nextScore)
      } else {
        setIndex((i) => i + 1)
      }
    }, 850)
  }

  const current = deck[index]

  return (
    <div className="flex min-h-[380px] flex-col justify-center bg-gradient-to-br from-emerald-50 via-cream to-amber-50 p-5 sm:p-6">
      {phase === 'intro' && (
        <div className="mx-auto max-w-lg text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-emerald-400 px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#111]">
            Nukkad Natak · {city.name}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            Swachh Tamasha 🎤
          </h3>
          <p className="mt-2 text-sm font-semibold text-ink/80">
            Outsmart <strong>5 classic desi mohalla excuses</strong> on stage in{' '}
            <strong>30 seconds</strong>! Pick the real Swachh Survekshan fix over
            mohalla jugaad to level up <strong>{city.name}</strong>!
          </p>
          <button
            type="button"
            onClick={start}
            className="mt-6 -skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-8 py-3 text-base font-black uppercase text-white shadow-[5px_5px_0_#111] hover:scale-105"
          >
            Start Nukkad Show →
          </button>
        </div>
      )}

      {phase === 'playing' && current && (
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-3 flex items-center justify-between text-xs font-black">
            <span className="rounded-lg border-2 border-ink bg-white px-3 py-1 text-ink">
              Scene {index + 1}/{deck.length} · Score {score}
            </span>
            <span
              className={`rounded-lg border-2 border-ink px-3 py-1 ${
                timeLeft <= 7 ? 'bg-red-600 text-white animate-pulse' : 'bg-saffron text-ink'
              }`}
            >
              ⏱ {timeLeft}s
            </span>
          </div>

          {quip && (
            <div
              className={`mb-2.5 rounded-xl border-2 border-ink px-3 py-1.5 text-xs font-black ${
                quip.ok ? 'bg-emerald-200 text-ink' : 'bg-red-100 text-red-800'
              }`}
            >
              🎤 Host: {quip.text}
            </div>
          )}

          <div className="rounded-2xl border-[3px] border-ink bg-white p-5 shadow-[4px_4px_0_#1F2A24]">
            <h4 className="text-base font-black text-ink sm:text-lg">{current.q}</h4>
            <div className="mt-4 grid grid-cols-1 gap-2.5">
              {current.options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  disabled={isAdvancing}
                  onClick={() => answer(opt.ok, current)}
                  className="cursor-pointer rounded-xl border-2 border-ink bg-cream p-3 text-left text-xs font-black text-ink shadow-[3px_3px_0_#111] transition-transform hover:-translate-y-0.5 hover:bg-saffron disabled:cursor-wait disabled:opacity-70"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="mx-auto max-w-md text-center">
          <span className="inline-block -skew-x-6 rounded-lg border-2 border-ink bg-saffron px-4 py-1 text-xs font-black uppercase text-ink">
            {correct > 0 ? 'Nukkad Show Complete!' : '0 Right Answers — Try Again!'}
          </span>
          <h3 className="mt-3 text-3xl font-black text-emerald-india">
            {correct}/{deck.length} Right · {score} pts!
          </h3>
          {quip && (
            <p className="mt-1.5 text-xs font-black text-ink/75">🎤 {quip.text}</p>
          )}
          <p className="mt-1.5 text-sm font-semibold text-ink/80">
            {correct === 0
              ? 'Score at least 1 right answer to earn Civic Sense & XP!'
              : 'Civic Sense, Cleanliness & 50-Level XP updated live!'}
            {lastRoundInfo?.gameId === 'dilemma' && lastRoundInfo.xpEarned > 0
              ? ` (+${lastRoundInfo.xpEarned} XP${lastRoundInfo.streak >= 2 ? ` · 🔥x${lastRoundInfo.streak}` : ''})`
              : ''}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={start}
              className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-emerald-500 px-7 py-2.5 text-sm font-black uppercase text-white shadow-[4px_4px_0_#111]"
            >
              Play Again ↻
            </button>
            {onReturnHub && (
              <button
                type="button"
                onClick={onReturnHub}
                className="-skew-x-6 cursor-pointer rounded-xl border-[3px] border-ink bg-white px-6 py-2.5 text-sm font-black uppercase text-ink shadow-[4px_4px_0_#111]"
              >
                Mera Shehar 3D 🏙️
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default DilemmaCard
