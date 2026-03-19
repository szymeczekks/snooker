import { useState } from 'react'

export default function FormSection({ recentForm, meta }) {
    const [active, setActive] = useState('A')
    const matches = active === 'A' ? recentForm.playerA : recentForm.playerB

    return (
        <div className="flex flex-col gap-3 pt-4">
            <div className="flex gap-1">
                {['A', 'B'].map(p => (
                    <button
                        key={p}
                        onClick={() => setActive(p)}
                        className="text-xs px-3 py-1 rounded-lg transition-colors"
                        style={{
                            fontFamily: 'var(--font-mono)',
                            background: active === p ? 'var(--color-bg-input)' : 'transparent',
                            border: `0.5px solid ${active === p ? 'var(--color-border)' : 'transparent'}`,
                            color: active === p ? 'var(--color-text-primary)' : 'var(--color-text-faint)',
                        }}
                    >
                        {p === 'A' ? meta.playerA : meta.playerB}
                    </button>
                ))}
            </div>
            <div className="flex flex-col">
                {matches.map((m, i) => (
                    <div
                        key={i}
                        className="flex items-center gap-3 py-2 text-xs"
                        style={{ borderBottom: '0.5px solid var(--color-border)' }}
                    >
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)', minWidth: '80px' }}>{m.date}</span>
                        <span className="flex-1" style={{ color: 'var(--color-text-secondary)' }}>{m.tournament} · {m.round}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>{m.opponent}</span>
                        <span className="font-medium" style={{ fontFamily: 'var(--font-mono)', color: m.result === 'W' ? '#AACC22' : '#E24B4A' }}>
                            {m.result} {m.score}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)', minWidth: '80px', textAlign: 'right' }}>
                            {m.avgPtsFor?.toFixed(1)} / {m.avgPtsAgainst?.toFixed(1)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}