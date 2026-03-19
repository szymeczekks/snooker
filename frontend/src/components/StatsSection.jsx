const ROWS = [
    { label: 'Frame win%', keyA: 'frameWinPct', keyB: 'frameWinPct', format: v => `${v?.toFixed(1)}%` },
    { label: 'Deciding frames win%', keyA: 'decidingFramesWinPct', keyB: 'decidingFramesWinPct', format: v => `${v?.toFixed(1)}%` },
    { label: 'First match win%', keyA: 'firstMatchWinPct', keyB: 'firstMatchWinPct', format: v => `${v?.toFixed(1)}%` },
    { label: 'Pts for / frame', keyA: 'pointsForPerFrame', keyB: 'pointsForPerFrame', format: v => v?.toFixed(1) },
    { label: 'Pts against / frame', keyA: 'pointsAgainstPerFrame', keyB: 'pointsAgainstPerFrame', format: v => v?.toFixed(1) },
    { label: 'Centuries', keyA: 'centuries', keyB: 'centuries', format: v => v },
    { label: 'Century rate (frames)', keyA: 'centuryRate', keyB: 'centuryRate', format: v => `co ${v} fr.` },
    { label: 'Best finish', keyA: 'bestFinish', keyB: 'bestFinish', format: v => v },
    { label: 'Prize money', keyA: 'prizeMoney', keyB: 'prizeMoney', format: v => `£${v?.toLocaleString()}` },
]

export default function StatsSection({ seasonStats, meta }) {
    const sA = seasonStats.playerA
    const sB = seasonStats.playerB

    return (
        <div className="flex flex-col pt-4">
            <div className="flex justify-between mb-2 px-1">
                <span className="text-xs font-medium" style={{ color: '#AACC22' }}>{meta.playerA}</span>
                <span className="text-xs font-medium" style={{ color: '#378ADD' }}>{meta.playerB}</span>
            </div>
            {ROWS.map(({ label, keyA, keyB, format }) => (
                <div
                    key={label}
                    className="flex items-center py-2 text-xs"
                    style={{ borderBottom: '0.5px solid var(--color-border)' }}
                >
                    <span className="font-medium w-20" style={{ color: 'var(--color-text-primary)' }}>{format(sA[keyA])}</span>
                    <span className="flex-1 text-center" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>{label}</span>
                    <span className="font-medium w-20 text-right" style={{ color: 'var(--color-text-primary)' }}>{format(sB[keyB])}</span>
                </div>
            ))}
        </div>
    )
}