import { projects, screen, mobility } from './projects.js'
import { followPointer } from './gaze.js'
import {
  createIcons,
  Download,
  Menu,
  LayoutGrid,
  Github,
  Linkedin,
  Mouse,
  MapPin,
  Search,
  ChevronsLeftRight,
  Quote,
  Mail,
  RotateCcw,
  Clapperboard,
  X,
  Plus,
  Activity,
  TrainFront,
  BriefcaseBusiness,
  Network,
  Trophy,
  Database,
  Terminal,
  NotebookTabs,
  ChartNoAxesCombined,
  Brain,
  PanelsTopLeft,
  BookOpen,
  Bell,
  Settings,
  Layers,
  Monitor,
  CircleDot,
} from 'lucide'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { startBuild } from './build.js'
gsap.registerPlugin(ScrollTrigger)
const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const icons = () =>
  createIcons({
    icons: {
      Download,
      Menu,
      LayoutGrid,
      Github,
      Linkedin,
      Mouse,
      MapPin,
      Search,
      ChevronsLeftRight,
      Quote,
      Mail,
      RotateCcw,
      Clapperboard,
      X,
      Plus,
      Activity,
      TrainFront,
      BriefcaseBusiness,
      Network,
      Trophy,
      Database,
      Terminal,
      NotebookTabs,
      ChartNoAxesCombined,
      Brain,
      PanelsTopLeft,
      BookOpen,
      Bell,
      Settings,
      Layers,
      Monitor,
      CircleDot,
    },
    attrs: { 'aria-hidden': 'true' },
  })
$('.cards').innerHTML = projects
  .map(
    (p, i) => `
  <article data-build="large"${p.featured ? ' class="featured"' : ''}>
    <div data-build class="thumb">${screen(p, 'card' + i)}</div>
    <div class="card-info">
      <div class="meta"><span data-build>${p.category}</span><span data-build>2026</span></div>
      <h3 data-build="type"><button data-index="${i}" aria-haspopup="dialog">${p.title}</button></h3>
      <p data-build="type">${p.intro}</p>
      <div class="tags">${p.tags.map((t) => `<span data-build>${t}</span>`).join('')}</div>
    </div>
  </article>`,
  )
  .join('')
$('.finished').innerHTML = screen(mobility)
$('.draft').innerHTML = screen(mobility)
$('.stack').innerHTML = [
  'Python',
  'SQL',
  'scikit-learn',
  'Hugging Face',
  'FastAPI',
  'PostgreSQL',
  'Docker',
  'pgvector',
]
  .map((t) => `<span data-build>${t}</span>`)
  .join('')
const experience = [
  [
    '2026',
    'Industrial AI intern',
    'Lear Corporation',
    'I developed MANTIS independently, from equipment history and real-time alarms to an AI assistant that answers questions with references to technical documents.',
  ],
  [
    '2025 — Present',
    'Data Science, Big Data & AI',
    'ENSA Tétouan',
    'Engineering studies in data science and AI. My projects span machine learning, vector search, model interpretation and the APIs that connect models to applications.',
  ],
  [
    '2023 — 2025',
    'Preparatory classes',
    'CPGE Moulay Idriss',
    'Two years of preparation in mathematics and science for the competitive engineering school entrance exams.',
  ],
  [
    '2023',
    'Mathematical Sciences A',
    'Lycée Lalla Amina',
    'I completed my Moroccan baccalaureate with a focus on mathematics.',
  ],
]
$('.timeline').innerHTML = experience
  .map(
    ([year, role, place, description]) =>
      `<details data-build><summary><span data-build>${year}</span><strong data-build>${role}</strong><span data-build>${place}</span><i data-lucide="plus"></i></summary><p>${description}</p></details>`,
  )
  .join('')
icons()

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
followPointer($('.portrait img'), reduced)
const lenis = new Lenis({ duration: 1.05, smoothWheel: !reduced.matches })
lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((t) => lenis.raf(t * 1000))
const closeMenu = () => {
  $('#nav').classList.remove('open')
  $('.menu').setAttribute('aria-expanded', 'false')
}
$('.menu').onclick = () =>
  $('.menu').setAttribute('aria-expanded', String($('#nav').classList.toggle('open')))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenu()
})
const dialog = $('dialog')
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]')
  if (link || !e.target.closest('header')) closeMenu()
  if (!link) return
  e.preventDefault()
  if (dialog.open) {
    dialog.close()
    lenis.start()
  }
  history.pushState(null, '', link.hash)
  lenis.scrollTo(link.hash, { immediate: reduced.matches })
  if (link.hash === '#comparison') $('.compare input').focus({ preventScroll: true })
})
for (const button of $$('article button'))
  button.onclick = () => {
    const p = projects[button.dataset.index]
    const repoLink = p.repo
      ? `<a href="https://github.com/${p.repo}" target="_blank" rel="noopener" class="primary"><i data-lucide="github"></i>View on GitHub</a>`
      : ''
    $('.detail').innerHTML = screen(p, 'expanded') + `
      <div class="card-info">
        <div class="meta">${p.category} · 2026</div>
        <h3 id="project-title">${p.title}</h3>
        <p>${p.detail}</p>
        <small>${p.note}</small>
        ${repoLink}
        ${p === mobility ? '<a href="#comparison" class="primary">Explore the prototype</a>' : ''}
      </div>`
    icons()
    lenis.stop()
    dialog.showModal()
  }
dialog.addEventListener('close', () => lenis.start())
dialog.onclick = (e) => {
  if (e.target === dialog || e.target.closest('.close')) dialog.close()
}
const search = $('.search input')
function filter() {
  const category = $('[aria-pressed=true]').textContent
  const phrase = search.value.trim().toLowerCase()
  let matches = 0
  $$('article').forEach((card, i) => {
    const p = projects[i]
    card.hidden =
      !(category === 'All' || category === p.category) ||
      ![p.title, p.category, p.intro, ...p.tags, p.detail].join(' ').toLowerCase().includes(phrase)
    if (!card.hidden) matches++
  })
  $('.cards').classList.toggle('filtered', matches !== projects.length)
  $('.empty').hidden = matches > 0
  ScrollTrigger.refresh()
}
for (const b of $$('.filters button'))
  b.onclick = () => {
    $$('.filters button').forEach((el) => el.setAttribute('aria-pressed', String(el === b)))
    filter()
  }
search.oninput = filter
$('.empty button').onclick = () => {
  search.value = ''
  $('.filters button').click()
}
$$('details').forEach((el) => (el.ontoggle = () => ScrollTrigger.refresh()))
const divider = $('.compare input')
function sync() {
  $('.compare').style.setProperty('--split', divider.value + '%')
  divider.setAttribute('aria-valuetext', divider.value + '% wireframe')
}
let sweeping = false
function stopSweep() {
  gsap.killTweensOf(divider)
  sweeping = false
  sync()
}
divider.onpointerdown = divider.oninput = stopSweep
function sweep() {
  sweeping = true
  gsap.fromTo(
    divider,
    { value: 96 },
    {
      value: 4,
      duration: 1.65,
      repeat: 1,
      yoyo: true,
      yoyoEase: true,
      ease: 'power2.inOut',
      onUpdate: sync,
      onRepeat() {
        gsap.killTweensOf(divider)
        gsap.to(divider, { value: 48, duration: 0.72, onUpdate: sync, onComplete: stopSweep })
      },
    },
  )
}
function fit() {
  const text = $('.display div')
  text.style.transform = 'none'
  text.style.transform = `scale(${text.parentElement.clientWidth / text.offsetWidth},${text.parentElement.clientHeight / text.offsetHeight})`
}
await document.fonts.ready
fit()
new ResizeObserver(fit).observe($('.display'))
startBuild({ lenis, reduced, sweep, stopSweep, sweeping: () => sweeping })
