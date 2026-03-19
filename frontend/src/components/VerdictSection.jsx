export default function VerdictSection({ verdict, meta }) {
    const { final, odds, valueBet, handicapBet, confidence, mainArgument, riskFactors } = verdict
    const eA = odds.playerA
    const eB = odds.playerB

    return (
        <div className="flex flex-col gap-4 pt-4">
            <div className="flex items-center gap-4">
                <PlayerVerdict
                    name={meta.playerA}
                    pct={final.playerA * 100}
                    bookmaker={eA.bookmaker}
                    implied={eA.impliedPct * 100}
                    edge={eA.edge * 100}
                    color="#AACC22"
                />
                <div className="w-px self-stretch" style={{ background: 'var(--color-border)' }} />
                <PlayerVerdict
                    name={meta.playerB}
                    pct={final.playerB * 100}
                    bookmaker={eB.bookmaker}
                    implied={eB.impliedPct * 100}
                    edge={eB.edge * 100}
                    color="#378ADD"
                    align="right"
                />
            </div>

            {!valueBet.exists && (
                <div className="text-xs px-3 py-2.5 rounded-lg" style={{ fontFamily: 'var(--font-mono)', background: '#FCEBEB', color: '#A32D2D' }}>
                    Brak value bet — edge poniżej progu 3%
                </div>
            )}
            {valueBet.exists && (
                <div className="text-xs px-3 py-2.5 rounded-lg" style={{ fontFamily: 'var(--font-mono)', background: '#EAF3DE', color: '#3B6D11' }}>
                    Value bet: {valueBet.player === 'A' ? meta.playerA : meta.playerB} @ {valueBet.odds} (edge: +{(valueBet.edge * 100).toFixed(1)}%)
                </div>
            )}
            {handicapBet.exists && (
                <div className="text-xs px-3 py-2.5 rounded-lg" style={{ fontFamily: 'var(--font-mono)', background: '#EAF3DE', color: '#3B6D11' }}>
                    Handicap: {handicapBet.player === 'A' ? meta.playerA : meta.playerB} {handicapBet.handicap} — {handicapBet.reason}
                </div>
            )}

            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: '#AACC22' }} />
                <span className="text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>
                    Pewność: {confidence}
                </span>
            </div>

            <p className="text-sm" style={{ color: 'var(--color-text-secondary)', lineHeight: '1.6', borderTop: '0.5px solid var(--color-border)', paddingTop: '12px' }}>
                {mainArgument}
            </p>

            <div className="flex flex-col gap-2">
                {riskFactors.map((r, i) => (
                    <div
                        key={i}
                        className="text-xs px-3 py-2"
                        style={{ color: 'var(--color-text-secondary)', background: 'var(--color-bg-input)', borderLeft: '2px solid #EF9F27' }}
                    >
                        {r}
                    </div>
                ))}
            </div>
        </div>
    )
}

function PlayerVerdict({ name, pct, bookmaker, implied, edge, color, align = 'left' }) {
    const edgePositive = edge >= 0
    return (
        <div className="flex-1" style={{ textAlign: align }}>
            <p className="text-xs mb-1" style={{ color: 'var(--color-text-faint)' }}>{name}</p>
            <p className="text-3xl font-medium" style={{ color }}>{pct.toFixed(1)}%</p>
            <p className="text-xs mt-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>
                kurs: {bookmaker} · impl: {implied.toFixed(1)}%
            </p>
            <span
                className="inline-block text-xs px-2 py-0.5 rounded mt-1"
                style={{
                    fontFamily: 'var(--font-mono)',
                    background: edgePositive ? '#EAF3DE' : '#FCEBEB',
                    color: edgePositive ? '#3B6D11' : '#A32D2D',
                }}
            >
                {edgePositive ? '+' : ''}{edge.toFixed(1)}% edge
            </span>
        </div>
    )
}