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
const git = 'https://github.com/OUSSAMA-444444/'
const projects = [
  {
    title: 'MANTIS',
    category: 'Industrial AI',
    icon: 'activity',
    tags: ['SCADA', 'LLM', 'Document retrieval'],
    intro: 'Live equipment monitoring with an assistant that cites technical manuals.',
    detail:
      'During my internship at Lear Corporation, I designed and built a system for tracking equipment, reviewing its history and managing alarms. I connected an AI assistant to the technical documentation so operators could verify its answers. I also implemented access controls for the dashboard and assistant.',
    note: 'Illustrative dashboard with sample equipment data. The implementation is private.',
  },
  {
    title: 'The Tumor Paradox',
    category: 'Research',
    icon: 'brain',
    tags: ['Computer vision', 'Grad-CAM', 'CNN'],
    intro: 'Can an MRI classifier get the answer right while looking in the wrong place?',
    detail:
      'I compared four classifiers on 3,064 MRI slices from 233 patients. I kept each patient’s scans in a single split, then used Grad-CAM and masked tumor regions to study which parts of the image influenced the predictions. Cropping around the tumor helped in development, but the advantage on the 47 held-out patients was inconclusive.',
    note: 'Research study using the Cheng Brain Tumor Dataset. Images from the project repository.',
    repo: 'the-tumor-paradox',
  },
  {
    title: 'NeonCharts',
    category: 'Fintech',
    icon: 'chart-no-axes-combined',
    tags: ['PostgreSQL', 'Serverless', 'TypeScript'],
    intro: 'A market dashboard combining price charts, news and AI summaries.',
    detail:
      'I worked on the data layer of this team project. I designed the PostgreSQL schema, modeled the financial data, optimized queries and wrote serverless functions. The interface brings price movements, economic events and news summaries into one view.',
    note: 'Interface recreation with illustrative market data.',
    repo: 'NeonCharts-Traiding-Platform',
  },
]
function chart(seed, id) {
  let value = 88
  const path = Array.from({ length: 120 }, (_, i) => {
    seed = (seed * 16807) % 2147483647
    value += (seed / 2147483647 - 0.5) * 13
    value += (85 - i * 0.51 + Math.sin(i / 5) * 8 - value) * 0.26
    return (i ? 'L' : 'M') + i * 3 + ',' + value.toFixed(1)
  }).join(' ')
  return `<svg viewBox="0 0 357 114" preserveAspectRatio="none" class="plot"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${path}V114H0Z" fill="url(#${id})"/><path d="${path}" stroke="currentColor" stroke-width="2" fill="none"/></svg>`
}
function screen(index, id) {
  const p = projects[index]
  const body = [
    `<strong>Line overview</strong><div class="mini-metrics"><span>Online<b>24</b></span><span>Alerts<b>02</b></span><span>Uptime<b>99.8%</b></span></div><div class="graph">Power consumption ${chart(820, id)}</div>`,
    `<strong>Attribution study</strong><div class="scans"><span></span><span></span><span></span></div><div class="captions"><span>Meningioma</span><span>Glioma</span><span>Pituitary</span></div><div class="study">3,064 slices &nbsp; / &nbsp; 233 patients &nbsp; / &nbsp; 4 models</div>`,
    `<strong>Market overview</strong><div class="market"><div class="graph">BTC / USD<b>$67,248.81 <em>+2.34%</em></b>${chart(7281, id)}</div><div class="watch">Watchlist${['AAPL', 'NVDA', 'MSFT', 'TSLA', 'AMZN'].map((v, i) => `<span>${v}<em>${['+1.2', '+3.8', '−0.4', '+2.1', '+0.8'][i]}%</em></span>`).join('')}</div></div>`,
  ][index]
  return `<div class="mock mock${index}" aria-hidden="true"><div class="window"><div class="topline"><i data-lucide="${p.icon}"></i>${p.title}<span>•••</span></div><div class="rail">${['panels-top-left', 'layers', 'bell', 'settings'].map((i) => `<i data-lucide="${i}"></i>`).join('')}</div><div class="workspace">${body}</div></div></div>`
}
$('.cards').innerHTML = projects
  .map(
    (p, i) => `
  <article data-build="large">
    <div data-build class="thumb">${screen(i, 'card' + i)}</div>
    <div class="card-info">
      <div class="meta"><span data-build>${p.category}</span><span data-build>2026</span></div>
      <h3 data-build="type"><button data-index="${i}" aria-haspopup="dialog">${p.title}</button></h3>
      <p data-build="type">${p.intro}</p>
      <div class="tags">${p.tags.map((t) => `<span data-build>${t}</span>`).join('')}</div>
    </div>
  </article>`,
  )
  .join('')
$('.finished').innerHTML = screen(2, 'after')
$('.draft').innerHTML = screen(2, 'before')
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
document.addEventListener('click', (e) => {
  if (!e.target.closest('header')) closeMenu()
})
for (const link of $$('a[href^="#"]'))
  link.onclick = (e) => {
    e.preventDefault()
    closeMenu()
    const hash = link.getAttribute('href')
    history.pushState(null, '', hash)
    lenis.scrollTo(hash, { immediate: reduced.matches })
  }
const dialog = $('dialog')
for (const button of $$('article button'))
  button.onclick = () => {
    const i = Number(button.dataset.index),
      p = projects[i]
    $('.detail').innerHTML =
      screen(i, 'expanded') +
      `<div class="card-info"><div class="meta">${p.category} · 2026</div><h3 id="project-title">${p.title}</h3><p>${p.detail}</p><small>${p.note}</small>${p.repo ? `<a href="${git + p.repo}" target="_blank" rel="noopener" class="primary"><i data-lucide="github"></i>View on GitHub</a>` : ''}</div>`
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
