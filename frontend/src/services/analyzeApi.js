const BASE_URL = 'http://localhost:3000'

export async function analyze(data) {
  const res = await fetch(`${BASE_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  return res.json()
}

export async function getUpcomingMatches() {
  const res = await fetch(`${BASE_URL}/upcoming-matches`);

  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  return res.json()
}