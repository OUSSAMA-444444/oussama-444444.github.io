const user = 'OUSSAMA-444444'
const api = 'https://api.github.com'
const endpoints = {
  repos: [`${api}/users/${user}`, 'public_repos'],
  commits: [`${api}/search/commits?q=author%3A${user}+is%3Apublic&per_page=1`, 'total_count'],
}

export function syncGitHubStats(update) {
  const interval = 5 * 60 * 1000
  let nextCheck = 0
  let timer

  for (const name of Object.keys(endpoints)) {
    try {
      const saved = localStorage.getItem(`${user}:${name}`)
      if (saved && /^\d+$/.test(saved)) update(name, saved)
    } catch {
      // Storage is optional in private browsing.
    }
  }

  async function refresh(name, [url, field]) {
    try {
      const response = await fetch(url, {
        credentials: 'omit',
        cache: 'no-cache',
        signal: AbortSignal.timeout(8000),
      })
      if (!response.ok) return
      const data = await response.json()
      const count = data[field]
      if (data.incomplete_results || !Number.isSafeInteger(count) || count < 0) return
      update(name, String(count))
      localStorage.setItem(`${user}:${name}`, String(count))
    } catch {
      // Keep the last successful count, or the HTML fallback on first visit.
    }
  }

  function check() {
    clearTimeout(timer)
    if (document.hidden) return
    const now = Date.now()
    if (now >= nextCheck) {
      nextCheck = now + interval
      for (const [name, endpoint] of Object.entries(endpoints)) refresh(name, endpoint)
    }
    timer = setTimeout(check, nextCheck - now)
  }

  check()
  document.addEventListener('visibilitychange', check)
  window.addEventListener('pageshow', check)
}
