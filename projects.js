export const mobility = {
  title: 'Mobility Copilot',
  category: 'AI apps',
  featured: true,
  icon: 'train-front',
  theme: 'railway',
  tags: ['FastAPI', 'Pydantic', 'Conversational AI'],
  intro: 'A train search prototype for passengers traveling from Rabat Ville to Casa Voyageurs.',
  detail:
    'Leaving earlier doesn’t always mean arriving sooner. In this example, the 09:25 train arrives twenty minutes before the 09:10 train. I designed Morocco 2030 Mobility Copilot to find the earliest arrival that fits a passenger’s schedule. I built and tested the FastAPI endpoint that validates passenger messages.',
  note: 'In development. The interface uses fictional journeys and has no live timetable connection.',
  preview: () => `
    <div class="request">Trains after 09:00 on 12 June?</div>
    <div class="ticket">
      <div class="ticket-heading">Earliest arrival <span>Sample data</span></div>
      <div class="journey-times">
        <div><b>09:25</b>Rabat Ville</div>
        <div class="route-line"><i data-lucide="train-front"></i></div>
        <div><b>10:20</b>Casa Voyageurs</div>
      </div>
      <div class="ticket-foot">12 June 2030 <span>Direct · 55 min</span></div>
    </div>`,
}

export const projects = [
  mobility,
  {
    title: 'MANTIS',
    category: 'Industrial AI',
    featured: true,
    icon: 'activity',
    preview: (id) => `<strong>Line overview</strong><div class="mini-metrics"><span>Online<b>24</b></span><span>Alerts<b>02</b></span><span>Uptime<b>99.8%</b></span></div><div class="graph">Power consumption ${chart(820, id)}</div>`,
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
    theme: 'violet',
    preview: () => `<strong>Attribution study</strong><div class="scans"><span></span><span></span><span></span></div><div class="captions"><span>Meningioma</span><span>Glioma</span><span>Pituitary</span></div><div class="study">3,064 slices &nbsp; / &nbsp; 233 patients &nbsp; / &nbsp; 4 models</div>`,
    tags: ['Computer vision', 'Grad-CAM', 'CNN'],
    intro: 'Can an MRI classifier get the answer right while looking in the wrong place?',
    detail:
      'I compared four classifiers on 3,064 MRI slices from 233 patients. I kept each patient’s scans in a single split, then used Grad-CAM and masked tumor regions to study which parts of the image influenced the predictions. Cropping around the tumor helped in development, but the advantage on the 47 held-out patients was inconclusive.',
    note: 'Research study using the Cheng Brain Tumor Dataset. Images from the project repository.',
    repo: 'OUSSAMA-444444/the-tumor-paradox',
  },
  {
    title: 'NeonCharts',
    category: 'Fintech',
    icon: 'chart-no-axes-combined',
    theme: 'teal',
    preview: (id) => `<strong>Market overview</strong><div class="market"><div class="graph">BTC / USD<b>$67,248.81 <em>+2.34%</em></b>${chart(7281, id)}</div><div class="watch">Watchlist${['AAPL', 'NVDA', 'MSFT', 'TSLA', 'AMZN'].map((v, i) => `<span>${v}<em>${['+1.2', '+3.8', '−0.4', '+2.1', '+0.8'][i]}%</em></span>`).join('')}</div></div>`,
    tags: ['PostgreSQL', 'Serverless', 'TypeScript'],
    intro: 'A market dashboard combining price charts, news and AI summaries.',
    detail:
      'I worked on the data layer of this team project. I designed the PostgreSQL schema, modeled the financial data, optimized queries and wrote serverless functions. The interface brings price movements, economic events and news summaries into one view.',
    note: 'Interface recreation with illustrative market data.',
    repo: 'OUSSAMA-444444/NeonCharts-Traiding-Platform',
  },
  {
    title: 'Career OS',
    category: 'AI apps',
    icon: 'briefcase-business',
    theme: 'blue',
    tags: ['React', 'Python', 'SQLite'],
    intro: 'A local workspace for finding internships and tracking applications, deadlines and follow-ups.',
    detail:
      'I built Career OS to bring job listings, application notes and calendar availability into a morning briefing. I can review a match, draft a reply and plan the next step while keeping the application history on my own computer.',
    note: 'Personal project. The preview uses fictional tasks.',
    preview: () => rows('Morning briefing', [
      ['New opportunities', '06 matches'],
      ['Prepare for interview', '10:00'],
      ['Review CV draft', '14:30'],
      ['Follow up', '16:00'],
    ]),
  },
  {
    title: 'MatchScope',
    category: 'Analytics',
    icon: 'trophy',
    theme: 'green',
    tags: ['Python', 'Streamlit', 'SQLite'],
    intro: 'A football research dashboard for comparing teams and testing forecasts on past matches.',
    detail:
      'I extended an existing football research project with a dashboard for Premier League and Champions League matches. Historical simulations use only the results available before each kickoff, so I can check how forecasts would have performed at the time.',
    note: 'Local extension of FootballBettingAgent. The preview uses sample results.',
    preview: () => `<strong>Team comparison</strong>
      <div class="scoreline">ARS <b>2 – 1</b> LIV</div>
      ${bars([['Possession', 56], ['Shots on target', 67], ['Duels won', 48]])}`,
  },
  {
    title: 'Olist BI Lab',
    category: 'Analytics',
    icon: 'database',
    theme: 'gold',
    tags: ['Power BI', 'PostgreSQL', 'XGBoost'],
    intro: 'Predicting low customer ratings at delivery from Brazilian marketplace orders.',
    detail:
      'I built the scoring pipeline for a team business intelligence project. I compared decision trees, Extra Trees and XGBoost to estimate the chance of a review of two stars or fewer. The pipeline writes the scores back to PostgreSQL for reporting in Power BI.',
    note: 'Team project using the Olist e-commerce dataset. The preview shows illustrative scores.',
    repo: 'BaidaneAyoub/BI_BDIA2',
    preview: () => `<strong>Risk of a low rating</strong>
      ${bars([['Order 1084', 84], ['Order 1256', 72], ['Order 1428', 51], ['Order 1123', 26], ['Order 1279', 12]])}`,
  },
  {
    title: 'SEA Platform',
    category: 'Systems',
    icon: 'network',
    theme: 'blue',
    tags: ['Docker Swarm', 'GlusterFS', 'Harbor'],
    intro: 'A four-node lab for testing what happens when part of a distributed app goes offline.',
    detail:
      'I ran two managers and two workers on four virtual machines. A small task app let me check whether both replicas saw the same changes and what stayed available when one node went down. I used Prometheus and Coroot to inspect the cluster.',
    note: 'All four virtual machines share one physical host.',
    preview: () => rows('Cluster health', [
      ['Manager 01', 'Leader'], ['Manager 02', 'Reachable'],
      ['Worker 01', '1 replica'], ['Worker 02', '1 replica'],
    ]),
  },
  {
    title: 'AI-Brain',
    category: 'AI apps',
    icon: 'notebook-tabs',
    theme: 'violet',
    tags: ['Obsidian', 'Markdown'],
    intro: 'A system of linked notes that helps AI assistants pick up work across sessions.',
    detail:
      'I organized my Obsidian vault around a project index. Each entry points to the current context, decisions and a handoff, so I can switch assistants without retelling the project history or sharing the whole vault.',
    note: 'The preview shows the structure of the notes with example content.',
    preview: () => rows('Project notebook', [
      ['Context', 'Overview'], ['Decisions', 'History'],
      ['Handoff', 'Next steps'], ['Resources', 'Links'],
    ]),
  },
  {
    title: 'Mini FastAPI AI Assistant',
    category: 'Systems',
    icon: 'terminal',
    tags: ['Python', 'FastAPI', 'Pydantic'],
    intro: 'A practice API for validating chat messages and handling invalid requests.',
    detail:
      'I separated the chat routes from the request schemas and added limits for message length, search terms and history IDs. The message endpoint echoes valid input so I can test the API before connecting a model.',
    note: 'Backend exercise. The preview illustrates sample HTTP responses.',
    repo: 'OUSSAMA-444444/mini-fastapi-project',
    preview: () => rows('Request log', [
      ['POST /chat/message', '200 OK'], ['GET /chat/history', '200 OK'],
      ['GET /chat/history/4', '404 Not Found'], ['POST /chat/preview', '200 OK'],
    ]),
  },
]

function rows(title, items) {
  return `<strong>${title}</strong><div class="preview-list">
    ${items.map(([label, value]) => `<div>${label}<em>${value}</em></div>`).join('')}
  </div>`
}

function bars(items) {
  return `<div class="preview-list">
    ${items.map(([label, value]) => `<div>${label}<span style="--value:${value}%"></span><em>${value}%</em></div>`).join('')}
  </div>`
}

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

export function screen(project, id) {
  return `<div class="mock ${project.theme || ''}" aria-hidden="true">
    <div class="window">
      <div class="topline"><i data-lucide="${project.icon}"></i>${project.title}<span>•••</span></div>
      <div class="rail">${['panels-top-left', 'layers', 'bell', 'settings'].map((i) => `<i data-lucide="${i}"></i>`).join('')}</div>
      <div class="workspace">${project.preview(id)}</div>
    </div>
  </div>`
}
