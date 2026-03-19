const cache = {
    date: null,
    data: null
};
const CACHE_TTL = 30 * 60000; // 30 minutes

export async function upcomingMatchesService() {
    if (new Date(cache.date).getTime() >= new Date(new Date().getTime() - CACHE_TTL) && cache.data?.length > 0) {
        return cache.data;
    }

    const res = await fetch('https://api.snooker.org/?t=14&tr=main', {
        headers: {
            'X-Requested-By': 'MinkoPredicting270'
        }
    });
    if (!res.ok) throw new Error('Wystąpił błąd podczas pobierania zbliżających się meczów.');
    let matches = await res.json();
    if (matches.length === 0 || !matches) return [];
    const data = [];
    const [rounds, players, events] = await Promise.all([
        getRounds(),
        getPlayers(),
        getEvents(),
    ]);

    for (const match of matches) {
        if (match.Player1ID === match.Player2ID) continue;
        const roundData = rounds.find(r => r.EventID === match.EventID && r.Round === match.Round);
        const player1Data = players.find(p => p.ID === match.Player1ID);
        const player2Data = players.find(p => p.ID === match.Player2ID);
        const eventData = events.find(e => e.ID === match.EventID);

        if (!roundData || !player1Data || !player2Data || !eventData) continue;

        data.push({
            id: match.ID,
            date: match.ScheduledDate,
            roundName: roundData?.RoundName,
            format: `BO${roundData?.Distance}`,
            eventName: eventData?.Name,
            player1: {
                name: player1Data?.FirstName,
                middleName: player1Data?.MiddleName,
                surname: player1Data?.LastName,
                photo: player1Data?.Photo,
            },
            player2: {
                name: player2Data?.FirstName,
                middleName: player2Data?.MiddleName,
                surname: player2Data?.LastName,
                photo: player2Data?.Photo,
            }
        });
    }
    cache.data = data;
    cache.date = new Date().toISOString();
    return data;
}

async function getRounds() {
    const year = new Date().getFullYear() - 1;
    const res = await fetch(`https://api.snooker.org/?t=12&s=${year}`, {
        headers: {
            'X-Requested-By': 'MinkoPredicting270'
        }
    });
    if (!res.ok) throw new Error('Wystąpił błąd podczas pobierania informacji o rundach.');
    let rounds = await res.json();
    if (rounds.length === 0 || !rounds) throw new Error('Wystąpił błąd podczas pobierania informacji o rundach.');
    return rounds;
}

async function getPlayers() {
    const year = new Date().getFullYear() - 1;
    const res = await fetch(`https://api.snooker.org/?t=10&st=p&s=${year}`, {
        headers: {
            'X-Requested-By': 'MinkoPredicting270'
        }
    });
    if (!res.ok) throw new Error('Wystąpił błąd podczas pobierania informacji o graczach.');
    let players = await res.json();
    if (players.length === 0 || !players) throw new Error('Wystąpił błąd podczas pobierania informacji o graczach.');
    return players;
}

async function getEvents() {
    const year = new Date().getFullYear() - 1;
    const res = await fetch(`https://api.snooker.org/?t=5&s=${year}&tr=main`, {
        headers: {
            'X-Requested-By': 'MinkoPredicting270'
        }
    });
    if (!res.ok) throw new Error('Wystąpił błąd podczas pobierania informacji o turniejach.');
    let events = await res.json();
    if (events.length === 0 || !events) throw new Error('Wystąpił błąd podczas pobierania informacji o turniejach.');
    return events;
}