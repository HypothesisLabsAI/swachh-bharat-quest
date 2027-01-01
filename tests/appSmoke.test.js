import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// Regression test preventing Sprint 6's TDZ ReferenceError (e54eee1):
// ensures no hook dependency array in App() references a top-level const/let declared AFTER that hook.
function findHookTdzForwardRefs(source) {
  const fnStart = source.indexOf('function App()')
  assert.ok(fnStart >= 0, 'function App() must exist in src/App.jsx')
  const lineOffset = source.slice(0, fnStart).split(/\r?\n/).length - 1
  const rawAfter = source.slice(fnStart)
  const rawLines = rawAfter.split(/\r?\n/)
  let appEndIdx = rawLines.length
  for (let i = 1; i < rawLines.length; i++) {
    if (rawLines[i] === '}') {
      appEndIdx = i + 1
      break
    }
  }
  const lines = rawLines.slice(0, appEndIdx)

  // Collect top-level (2-space indented) const/let declarations inside App()
  const declaredLine = new Map()
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const simpleMatch = line.match(/^  (?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/)
    if (simpleMatch) {
      declaredLine.set(simpleMatch[1], i)
      continue
    }
    const arrayMatch = line.match(/^  (?:const|let)\s+\[([^\]]+)\]\s*=/)
    if (arrayMatch) {
      for (const raw of arrayMatch[1].split(',')) {
        const name = raw.split('=')[0].trim()
        if (/^[A-Za-z_$][\w$]*$/.test(name)) {
          declaredLine.set(name, i)
        }
      }
      continue
    }
    const objMatch = line.match(/^  (?:const|let)\s+\{([^}]+)\}\s*=/)
    if (objMatch) {
      for (const raw of objMatch[1].split(',')) {
        const local = raw.split(':').pop().split('=')[0].trim()
        if (/^[A-Za-z_$][\w$]*$/.test(local)) {
          declaredLine.set(local, i)
        }
      }
    }
  }

  // Scan top-level hook dependency arrays (useEffect, useMemo, useCallback, multiline arrays)
  const violations = []
  for (let i = 0; i < lines.length; i++) {
    const prev = i > 0 ? lines[i - 1] : ''
    let rawDeps = null
    const singleClose = lines[i].match(/^  \}\s*,\s*\[([^\]]*)\]\s*\)/)
    const inlineHook = lines[i].match(/^  (?:const\s+.*=\s*)?(?:useEffect|useMemo|useCallback)\(.*,\s*\[([^\]]*)\]\s*\)/)
    const prevIsHookLine = /\b(useEffect|useMemo|useCallback)\b|\},|=>/.test(prev)
    const standAloneDeps = prevIsHookLine && lines[i].match(/^    \[([^\]]+)\]\s*,?\s*$/)
    if (singleClose) rawDeps = singleClose[1]
    else if (inlineHook) rawDeps = inlineHook[1]
    else if (standAloneDeps) rawDeps = standAloneDeps[1]
    if (rawDeps == null) continue

    const deps = rawDeps
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((expr) => expr.split('.')[0].split('?')[0].split('[')[0].trim())
    for (const dep of deps) {
      if (declaredLine.has(dep) && declaredLine.get(dep) > i) {
        violations.push({
          dep,
          usedAtLine: lineOffset + i + 1,
          declaredAtLine: lineOffset + declaredLine.get(dep) + 1,
        })
      }
    }
  }
  return violations
}

test('src/App.jsx has zero forward-referenced TDZ hook dependencies', () => {
  const appPath = path.resolve(process.cwd(), 'src/App.jsx')
  const source = fs.readFileSync(appPath, 'utf8')
  const violations = findHookTdzForwardRefs(source)
  assert.deepEqual(violations, [], `TDZ forward refs found: ${JSON.stringify(violations)}`)
})

test('findHookTdzForwardRefs catches synthetic useEffect and useMemo forward-reference bugs', () => {
  const broken = [
    'function App() {',
    '  useEffect(() => {',
    '  }, [laterVar.size, safeVar])',
    '  const x = useMemo(() => laterObj.a,',
    '    [laterObj],',
    '  )',
    '  const laterVar = new Set()',
    '  const { laterObj } = getThing()',
    '}',
  ].join('\n')
  const hits = findHookTdzForwardRefs(broken)
  assert.deepEqual(
    hits.map((h) => h.dep).sort(),
    ['laterObj', 'laterVar'],
  )
})
