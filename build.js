import { syncGitHubStats } from './github-stats.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const colors = ['#ffa94d', '#3bd9ec', '#a98bff', '#ff7eb3', '#5ee6b0', '#ffd43b', '#ff8a80', '#7aa8ff']
const arrow = (color) =>
  `<svg viewBox="0 0 23 26" fill="${color}"><path d="M2.1 1.6c-.7-.4-1.3.1-1.1.9l4.5 20.8c.2.9 1.2 1 1.6.3l4.5-7.8 9-.9c.9-.1 1.1-1.1.4-1.6Z" stroke="white" stroke-width="1.45" stroke-linejoin="round"/></svg>`
// Anchors keep the resting pointers away from the portrait and the hero text.
const desktop = [
  [17, 37, 2, 'Layout'],
  [65.5, 46, 1, 'Vision'],
  [91.3, 58, 4, 'Data'],
  [3.1, 24, 1],
  [24.5, 10, 3],
  [42, 16, 5],
  [59, 9, 4],
  [77, 29, 7],
  [97, 40, 5],
  [33.5, 53, 4],
  [1.55, 67, 7],
  [33.5, 74, 0],
  [40, 86, 3],
  [63, 81, 2],
  [73, 68, 6],
  [92, 84, 7],
  [18, 91, 5],
  [74, 90, 0],
  [4, 48, 2],
  [84, 12, 3],
  [61, 59, 7],
  [34, 32, 6],
]
const mobile = [
  [5, 22, 2, 'Layout'],
  [76, 33, 1, 'Vision'],
  [91, 71, 4],
  [2, 11, 1],
  [35, 7, 3],
  [59, 14, 5],
  [80, 9, 4],
  [91, 22, 7],
  [95, 43, 5],
  [17, 38, 4],
  [1, 63, 7],
  [6, 69, 0],
  [2, 88, 3],
  [95, 54, 2],
  [74, 44, 6],
  [92, 88, 7],
  [28, 91, 5],
  [70, 90, 0],
  [4, 48, 2],
  [84, 14, 3],
  [92, 62, 7],
  [11, 31, 6],
]
const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
const place = (el, x, y) => {
  el.style.transform = `translate3d(${x}px,${y}px,0)`
}

export function startBuild({ lenis, reduced, sweep, stopSweep, sweeping }) {
  const container = $('.agents'),
    dock = $('.dock'),
    status = $('.status')
  const stages = $$('[data-stage]'),
    elements = $$('[data-build]')
  const original = new Map(elements.map((el) => [el, el.textContent]))
  const hiddenText = window.Highlight ? new Highlight() : null
  if (hiddenText) CSS.highlights.set('typing-rest', hiddenText)
  // A tag row, a category/date pair and a journey date/title each share a layer.
  const layerOf = (el) =>
    el.closest('.tags,.meta') || (el.matches('summary > :nth-child(-n+2)') ? el.parentElement : el)
  const allLayers = new Set(elements.map(layerOf))
  const agents = [],
    triggers = [],
    work = new Set(),
    pending = new Map(),
    queue = [],
    waiting = new Set()
  let layers = 0,
    finished = false,
    heroDone = false,
    film = false,
    mergeStart = 0,
    heroHeight = 0
  let following = 0,
    lastScroll = 0,
    activeStage = 0,
    faceBounds,
    protectedAreas = []
  const timed = (delay, fn) => {
    const job = gsap.delayedCall(delay, () => {
      work.delete(job)
      fn()
    })
    work.add(job)
  }
  function update() {
    $('.total').textContent = finished ? '1 agent' : agents.length + ' agents'
    $('.layers').textContent = layers + ' / ' + allLayers.size + ' layers'
    $('.track div').style.width = (100 * layers) / allLayers.size + '%'
    dock.classList.toggle('live', finished)
    status.lastChild.textContent = finished ? 'Live' : 'Building'
    status.title = finished ? 'All layers built' : 'Finish animation'
    status.setAttribute('aria-label', status.title)
    status.disabled = finished
  }
  function addAgents(n) {
    while (agents.length < n) {
      const i = agents.length,
        el = document.createElement('div')
      const [x, y, c, name] = (innerWidth <= 760 ? mobile : desktop)[i]
      el.className = 'agent'
      el.style.setProperty('--color', colors[c])
      el.innerHTML = arrow(colors[c]).repeat(2) + (name ? `<em>${name}</em>` : '')
      container.append(el)
      agents.push({ el, i, x: (innerWidth * x) / 100, y: (innerHeight * y) / 100, task: null })
    }
    $('.swarm').innerHTML = [colors[2], colors[1], colors[0]].map(arrow).join('')
    update()
  }
  function measureHero() {
    heroHeight = $('.hero').offsetHeight
    const portrait = $('.portrait').getBoundingClientRect()
    faceBounds = {
      left: portrait.left + portrait.width * 0.245,
      right: portrait.left + portrait.width * 0.705,
      top: portrait.top + scrollY + portrait.height * 0.025,
      bottom: portrait.top + scrollY + portrait.height * 0.59,
    }
    protectedAreas = $$('.intro > *, .stats dt, .stats dd, .base > *, header > *').map((el) => {
      const r = el.getBoundingClientRect()
      return {
        left: r.left - 4,
        right: r.right + 4,
        top: r.top + scrollY - 2,
        bottom: r.bottom + scrollY + 2,
      }
    })
  }
  function idle(a, t) {
    const narrow = innerWidth <= 760
    const [x, y] = (narrow ? mobile : desktop)[a.i]
    const phase = t * 0.86 + a.i * 2.4
    const wave = narrow ? 4 : 10
    const drift = Math.min(scrollY / Math.max(1, heroHeight * 0.68), 1)
    const lane = a.i % 2 === 0 ? 1 : -1
    const edge =
      (lane === 1 ? 0 : 100) + lane * (narrow ? 2.8 : 1.4 + ((a.i * 17) % 25) / 10) - 1100 / innerWidth
    const margin = drift > 0.85
    a.el.classList.toggle('resting', margin)
    if (margin) a.el.style.opacity = narrow ? '.60' : '.83'
    else a.el.style.opacity = ''
    const awayY = 5 + ((Math.floor(a.i / 2) * 5 + activeStage + 3 * (a.i % 2)) % 11) * 8.4
    let tx =
      ((x * (1 - drift) + edge * drift) * innerWidth) / 100 + Math.sin(phase) * wave * (1 - drift * 0.7)
    let ty =
      ((y * (1 - drift) + awayY * drift) * Math.min(innerHeight, heroHeight)) / 100 +
      Math.cos(phase * 0.87) * wave -
      following
    const size = narrow ? 16 : 22
    const intersects = (x, y, w, h) =>
      protectedAreas.some((r) => x + w > r.left && x < r.right && y + h > r.top && y < r.bottom)
    if (drift < 0.1 && intersects(tx, ty + scrollY, size, size)) {
      // Sweep away from the name, links and stats at narrower breakpoints.
      if (narrow || tx < innerWidth * 0.09 || tx > innerWidth * 0.8)
        tx = tx < innerWidth / 2 ? 2 : innerWidth - size - 2
      else tx = innerWidth * 0.335
    }
    // Reserve the moving portrait at every aspect ratio, including during scroll.
    const face = faceBounds
    if (ty + scrollY + size > face.top && ty + scrollY < face.bottom &&
        tx + size > face.left && tx < face.right) {
      tx = tx < innerWidth / 2 ? face.left - size - 5 : face.right + 5
    }
    a.x += (clamp(tx, 2, innerWidth - size - 1) - a.x) * 0.13
    a.y += (clamp(ty, 0, innerHeight - 30) - a.y) * 0.13
    const label = a.el.querySelector('em')
    if (label)
      label.hidden =
        drift > 0.1 || a.x > innerWidth - 83 || intersects(a.x + size, a.y + size + scrollY, 57, 22) ||
        (a.x + size + 57 > face.left && a.x + size < face.right &&
         a.y + size + scrollY + 22 > face.top && a.y + size + scrollY < face.bottom)
  }
  function merge() {
    finished = true
    mergeStart = gsap.ticker.time
    agents.forEach((a) => {
      a.from = [a.x, a.y]
      a.el.className = 'agent busy'
    })
    update()
  }
  function complete(el) {
    const layer = layerOf(el)
    pending.set(layer, pending.get(layer) - 1)
    if (!pending.get(layer)) {
      layers++
      update()
    }
    if (!heroDone && el.closest('#home'))
      heroDone = !elements.some((e) => e.closest('#home') && pending.get(layerOf(e)) > 0)
    if (layers === allLayers.size) merge()
  }
  function nearest(x, y) {
    const idleAgents = agents.filter((a) => !a.task)
    return idleAgents.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
  }
  function release(a) {
    a.task = null
    a.el.className = 'agent'
  }
  function draw(el) {
    const rect = el.getBoundingClientRect(),
      type = el.dataset.build
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight + 80) {
      el.style.opacity = ''
      complete(el)
      return true
    }
    const a = nearest(rect.left, rect.top)
    if (!a) return false
    const sign = type === 'sign',
      count = type === 'count',
      typeIn = type === 'type'
    const box = document.createElement('div')
    box.className = 'selection'
    box.innerHTML = '<span></span>'
    if (count) box.style.setProperty('--stroke', '#e3261b')
    container.prepend(box)
    const team = []
    if (['large', 'image', 'sign'].includes(type)) {
      for (let i = 0; i < 2; i++) {
        const helper = agents.filter((b) => !b.task && b !== a)[0]
        if (!helper || agents.filter((b) => !b.task).length < 5) break
        helper.task = 'assist'
        helper.el.classList.add('busy')
        team.push(helper)
      }
    }
    a.el.className = 'agent busy'
    a.el.style.opacity = ''
    const from = { x: a.x, y: a.y },
      start = gsap.ticker.time
    const duration = typeIn
      ? clamp(el.textContent.length * 0.012, 0.24, 0.65)
      : count
        ? 0.57
        : sign
          ? 0.55
          : 0.28
    const text = el.textContent
    let revealed = false,
      lastN = -1
    // Keep the original line breaks and dimensions while exposing one character at a time.
    const range = document.createRange(),
      nodes = []
    if (typeIn) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) nodes.push([walker.currentNode, walker.currentNode.nodeValue])
    }
    const fly = 0.17,
      drag = sign ? 0.37 : 0.21
    a.task = (t) => {
      const elapsed = t - start,
        r = el.getBoundingClientRect()
      const f = 1 - (1 - clamp(elapsed / fly, 0, 1)) ** 3
      const d = clamp((elapsed - fly) / drag, 0, 1)
      const p = clamp((elapsed - fly - drag) / duration, 0, 1)
      const w = r.width * d,
        h = r.height * d
      a.x = from.x + (r.left - from.x) * f + w
      a.y = from.y + (r.top - from.y) * f + h
      team.forEach((b, j) => {
        b.x += ((j ? r.left : r.right) - b.x) * 0.19
        b.y += ((j ? r.bottom : r.top) - b.y) * 0.19
      })
      box.hidden = d === 0
      place(box, r.left, r.top)
      box.style.width = w + 'px'
      box.style.height = h + 'px'
      box.firstChild.textContent = Math.round(w) + ' × ' + Math.round(h)
      if (d === 1 && !revealed) {
        revealed = true
        box.style.background = '#35363b91'
        el.style.opacity = '1'
        if (sign) {
          el.firstChild.innerHTML = [...text].map((ch) => '<span>' + ch + '</span>').join('')
        }
        if (typeIn) {
          a.el.classList.add('typing')
          range.selectNodeContents(el)
          hiddenText?.add(range)
        }
      }
      if (!revealed) return
      box.style.opacity = Math.max(0, 1 - 4 * p)
      if (typeIn) {
        const n = Math.ceil(p * text.length)
        if (n !== lastN) {
          let offset = n
          for (const [node, str] of nodes) {
            if (offset <= str.length) {
              range.setStart(node, offset)
              break
            }
            offset -= str.length
          }
          lastN = n
        }
        if (!hiddenText) el.style.clipPath = 'inset(0 ' + 100 * (1 - p) + '% 0 0)'
        const point = range.cloneRange()
        point.collapse(true)
        const caret = point.getBoundingClientRect()
        if (caret.height) {
          a.x = caret.right
          a.y = caret.y + caret.height / 2
        }
      } else if (count) {
        // A GitHub response can arrive in the middle of the count-up.
        const goal = original.get(el)
        el.textContent = String(Math.round(Number(goal) * (1 - (1 - p) ** 3))).padStart(goal.length, '0')
      } else if (sign) {
        const wipe = Math.min(1, p * 1.7)
        el.style.clipPath = 'inset(0 0 ' + (1 - wipe) * 100 + '% 0)'
        a.x = r.left + r.width * (1 - wipe * 0.74)
        a.y = r.top + r.height * wipe
        el.style.opacity = p > 0.58 && p < 0.83 && Math.floor(p * 26) % 2 ? '.56' : '1'
        ;[1, 4, 7].forEach(
          (n, j) =>
            (el.firstChild.children[n].style.opacity = Math.abs(p - 0.74 - j * 0.075) < 0.045 ? '.24' : '1'),
        )
      } else el.style.opacity = String(Math.min(1, p * 1.45))
      if (p === 1) {
        if (typeIn) hiddenText?.delete(range)
        if (sign) el.firstChild.textContent = text
        el.style.opacity = ''
        el.style.clipPath = ''
        box.remove()
        release(a)
        team.forEach(release)

        complete(el)
        if (el.matches('.compare') && !reduced.matches) {
          if (el.getBoundingClientRect().top < innerHeight * 0.52) sweep()
          else
            triggers.push(
              ScrollTrigger.create({ trigger: el, start: 'clamp(top 48%)', once: true, onEnter: sweep }),
            )
        }
      }
    }
    return true
  }
  function stage(section, i) {
    if (finished) return
    activeStage = i
    addAgents(Math.min(22, 18 + 2 * i))
    section.querySelectorAll('[data-build]').forEach((el, j) => {
      const delay = i === 0 ? j * 0.055 : Math.min(j * 0.04, 1.3)
      if (i > 0 && el.getBoundingClientRect().top > innerHeight * 0.94 && el.getClientRects().length) {
        waiting.add(el)
      } else timed(delay, () => queue.push(el))
    })
  }
  function tick(time, dt) {
    if (reduced.matches || (finished && !agents.length && !film)) return
    following = following * 0.82 + clamp(scrollY - lastScroll, -45, 45) * 0.35
    lastScroll = scrollY
    // Re-check the actual layout as filtering can hide whole cards or move them up.
    if (waiting.size) {
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      for (const el of waiting) {
        const r = el.getBoundingClientRect()
        if (atEnd || !r.height || r.top <= innerHeight * 0.88) {
          waiting.delete(el)
          timed(((queue.length + work.size) % 4) * 0.04, () => queue.push(el))
        }
      }
    }
    while (queue.length && draw(queue[0])) queue.shift()
    agents.forEach((a) => {
      if (finished) {
        const p = clamp((time - mergeStart) / 0.84, 0, 1),
          d = 1 - (1 - p) ** 3
        if (a.from) {
          a.x = a.from[0] * (1 - d) + innerWidth * 0.5 * d
          a.y = a.from[1] * (1 - d) + innerHeight * 0.5 * d
        }
        if (p === 1 && !a.el.classList.contains('settled')) {
          if (a.i) {
            a.el.remove()
            a.el.classList.add('settled')
          } else {
            a.el.innerHTML = arrow('white')
            a.el.classList.add('settled')
            $('.swarm').innerHTML = arrow('white')
          }
          a.from = null
        }
        if (p === 1 && a.i === 0 && time - mergeStart > 1.3) {
          const r = $('.swarm').getBoundingClientRect()
          a.x += (r.left - 8 - a.x) * 0.095
          a.y += (r.top - a.y) * 0.095
          if (Math.abs(r.top - a.y) < 1) a.el.hidden = true
        }
      } else if (!a.task) idle(a, time)
      else if (typeof a.task === 'function') a.task(time)
      place(a.el, a.x, a.y)
    })
    if (finished && agents[0]?.el.hidden) agents.length = 0
    if (film && heroDone && !$('dialog').open) {
      const speed = sweeping() ? 8 : agents.some((a) => a.task) || queue.length ? 110 : 190
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
        if (finished) setFilm(false)
      } else lenis.scrollTo(lenis.scroll + (Math.min(dt, 48) * speed) / 1000, { immediate: true })
    }
  }
  function setFilm(on) {
    film = on && !reduced.matches
    document.documentElement.classList.toggle('film', film)
  }
  function reset(instant = false) {
    stopSweep()
    hiddenText?.clear()
    triggers.splice(0).forEach((tr) => tr.kill())
    work.forEach((job) => job.kill())
    work.clear()
    waiting.clear()
    queue.length = 0
    agents.length = 0
    container.replaceChildren()
    pending.clear()
    finished = false
    heroDone = false
    layers = 0
    activeStage = 0
    for (const el of elements) {
      if (el.dataset.build === 'sign') el.firstChild.textContent = original.get(el)
      else if (el.dataset.build === 'count') el.textContent = original.get(el)
      el.style.clipPath = ''
      el.style.opacity = instant ? '' : '0'
      pending.set(layerOf(el), (pending.get(layerOf(el)) || 0) + 1)
    }
    measureHero()
    if (instant) {
      layers = allLayers.size
      finished = heroDone = true
      $('.swarm').innerHTML = arrow('white')
      update()
      return
    }
    stage(stages[0], 0)
    stages
      .slice(1)
      .forEach((s, j) =>
        triggers.push(
          ScrollTrigger.create({
            trigger: s,
            start: 'clamp(top 80%)',
            once: true,
            onEnter: () => stage(s, j + 1),
          }),
        ),
      )
    ScrollTrigger.refresh()
  }
  function replay(auto = false) {
    setFilm(auto)
    history.replaceState(null, '', location.pathname + (auto ? '?film' : ''))
    lenis.scrollTo(0, { immediate: true })
    $('.search input').value = ''
    $('.filters button').click()
    $$('details').forEach((item) => (item.open = false))
    $('.compare input').value = 50
    reset(reduced.matches)
  }
  $$('.replay').forEach((btn) => (btn.onclick = () => replay(film)))
  $('.film-toggle').onclick = () => replay(true)
  status.onclick = () => {
    setFilm(false)
    reset(true)
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setFilm(false)
    if (
      e.key.toLowerCase() !== 'f' ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.repeat ||
      e.target.closest('input') ||
      $('dialog').open
    )
      return
    if (film) setFilm(false)
    else if (finished) replay(true)
    else setFilm(true)
  })
  for (const event of ['touchstart', 'wheel', 'pointerdown']) {
    window.addEventListener(
      event,
      (e) => {
        if (film && !e.target.closest('.replay')) setFilm(false)
      },
      { passive: true },
    )
  }
  reduced.addEventListener('change', () => {
    setFilm(false)
    reset(reduced.matches)
  })
  window.addEventListener('resize', measureHero)
  gsap.ticker.add(tick)
  syncGitHubStats((name, value) => {
    const el = document.querySelector(`[data-github="${name}"]`)
    original.set(el, value)
    el.textContent = value
  })
  setFilm(new URLSearchParams(location.search).has('film'))
  reset(reduced.matches)
  document.documentElement.classList.remove('starting')
}
