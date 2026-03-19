function AdjPill({ value }) {
    const label = (value > 0 ? '+' : '') + (value * 100).toFixed(0) + '%'
    const style = value > 0
        ? { background: '#EAF3DE', color: '#3B6D11' }
        : value < 0
        ? { background: '#FCEBEB', color: '#A32D2D' }
        : { background: 'var(--color-bg-input)', color: 'var(--color-text-faint)', border: '0.5px solid var(--color-border)' }

    return (
        <span className="text-xs px-2 py-0.5 rounded" style={{ fontFamily: 'var(--font-mono)', ...style }}>
            {label}
        </span>
    )
}

export default function AdjustmentsSection({ adjustments }) {
    return (
        <div className="flex flex-col pt-4">
            {adjustments.map((a, i) => (
                <div
                    key={i}
                    className="flex items-start gap-3 py-3 text-xs"
                    style={{ borderBottom: '0.5px solid var(--color-border)' }}
                >
                    <span className="font-medium w-32 flex-shrink-0" style={{ color: 'var(--color-text-primary)' }}>{a.factor}</span>
                    <div className="flex gap-1 flex-shrink-0">
                        <AdjPill value={a.adjustmentA} />
                        <AdjPill value={a.adjustmentB} />
                    </div>
                    <span className="flex-1" style={{ color: 'var(--color-text-faint)', lineHeight: '1.5' }}>{a.reason}</span>
                </div>
            ))}
        </div>
    )
}