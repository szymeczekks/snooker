export default function H2HSection({ h2h, meta }) {
    const s = h2h.stats

    return (
        <div className="flex flex-col gap-4 pt-4">
            <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg p-3" style={{ background: 'var(--color-bg-input)' }}>
                    <p className="text-xs mb-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>Mecze</p>
                    <p className="text-xl font-medium">{s.playerAWins} – {s.playerBWins}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-faint)' }}>{s.matchesPlayed} rozegranych</p>
                </div>
                <div className="rounded-lg p-3" style={{ background: 'var(--color-bg-input)' }}>
                    <p className="text-xs mb-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>Win% {meta.playerA}</p>
                    <p className="text-xl font-medium" style={{ color: '#AACC22' }}>{s.playerAWinPct}%</p>
                </div>
                <div className="rounded-lg p-3" style={{ background: 'var(--color-bg-input)' }}>
                    <p className="text-xs mb-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>Frejmy A/B</p>
                    <p className="text-xl font-medium">{s.playerAFramesPct}% / {s.playerBFramesPct}%</p>
                </div>
            </div>
            <div className="flex flex-col">
                {h2h.lastThreeMatches.map((m, i) => (
                    <div
                        key={i}
                        className="flex items-center gap-3 py-2 text-xs"
                        style={{ borderBottom: '0.5px solid var(--color-border)' }}
                    >
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)', minWidth: '80px' }}>{m.date}</span>
                        <span className="flex-1" style={{ color: 'var(--color-text-secondary)' }}>{m.tournament} · {m.round}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>{m.format}</span>
                        <span className="font-medium" style={{ fontFamily: 'var(--font-mono)', color: m.winner === 'A' ? '#AACC22' : '#378ADD' }}>
                            {m.score}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}