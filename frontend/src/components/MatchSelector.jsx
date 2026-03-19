import { useState } from "react"

export default function MatchSelector({ matches, onSelect }) {
    const [hoveredId, setHoveredId] = useState(null);
    const [selectedId, setSelectedId] = useState(null);

    const handleSelect = (match) => {
        setSelectedId(match.id)
        onSelect(match)
    }

    return (
        <div className="flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>
                Nadchodzące mecze
            </p>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {matches.map((match) => (
                    <div
                        key={match.id}
                        onClick={() => handleSelect(match)}
                        onMouseEnter={() => setHoveredId(match.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="rounded-xl p-3 cursor-pointer transition-all"
                        style={{
                            background: 'var(--color-bg-card)',
                            border: (selectedId === match.id || hoveredId === match.id)
                                ? '1.5px solid #AACC22'
                                : '0.5px solid var(--color-border)',
                        }}
                    >
                        <p className="text-xs uppercase tracking-wider mb-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>
                            {match.eventName}
                        </p>
                        <p className="text-xs mb-2" style={{ color: 'var(--color-text-faint)' }}>
                            {match.roundName}
                        </p>
                        <p className="text-sm mb-2">
                            {new Date(match.date).toLocaleString()}
                        </p>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{match.player1.name} {match.player1.surname}</span>
                            <span className="text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>vs</span>
                            <span className="text-sm font-medium">{match.player2.name} {match.player2.surname}</span>
                        </div>
                        <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded" style={{ fontFamily: 'var(--font-mono)', color: '#AACC22', border: '0.5px solid #AACC22' }}>
                            {match.format}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}