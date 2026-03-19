export default function EloSection({ elo, meta }) {
    const diff = (elo.playerA.rating - elo.playerB.rating).toFixed(0)

    return (
        <div className="flex flex-col gap-4 pt-4">
            <div className="grid grid-cols-3 gap-2">
                <MetricCard
                    label={meta.playerA}
                    value={elo.playerA.rating.toFixed(0)}
                    sub={`+${elo.playerA.change3m.toFixed(1)} / 3M`}
                    valueColor="#AACC22"
                />
                <MetricCard
                    label={meta.playerB}
                    value={elo.playerB.rating.toFixed(0)}
                    sub={`+${elo.playerB.change3m.toFixed(1)} / 3M`}
                    valueColor="#378ADD"
                />
                <MetricCard
                    label="Różnica ELO"
                    value={diff}
                    sub={`na korzyść ${meta.playerA}`}
                />
            </div>
            <div className="flex flex-col gap-2">
                <ProbBar label={meta.playerA} pct={elo.playerA.probability * 100} color="#AACC22" />
                <ProbBar label={meta.playerB} pct={elo.playerB.probability * 100} color="#378ADD" />
            </div>
        </div>
    )
}

function MetricCard({ label, value, sub, valueColor }) {
    return (
        <div className="rounded-lg p-3" style={{ background: 'var(--color-bg-input)' }}>
            <p className="text-xs mb-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>{label}</p>
            <p className="text-xl font-medium" style={{ color: valueColor || 'var(--color-text-primary)' }}>{value}</p>
            {sub && <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-faint)' }}>{sub}</p>}
        </div>
    )
}

function ProbBar({ label, pct, color }) {
    return (
        <div className="flex items-center gap-3">
            <span className="text-xs w-28 text-right" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>{label}</span>
            <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--color-border)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct.toFixed(1)}%`, background: color }} />
            </div>
            <span className="text-xs w-10 font-medium" style={{ fontFamily: 'var(--font-mono)', color }}>{pct.toFixed(1)}%</span>
        </div>
    )
}