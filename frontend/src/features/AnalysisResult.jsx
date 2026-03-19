import AnalysisSection from '../components/AnalysisSection'
import EloSection from '../components/EloSection'
import FormSection from '../components/FormSection'
import StatsSection from '../components/StatsSection'
import H2HSection from '../components/H2HSection'
import AdjustmentsSection from '../components/AdjustmentsSection'
import VerdictSection from '../components/VerdictSection'

export default function AnalysisResult({ data }) {
    if (!data) return null
    const { meta, elo, recentForm, seasonStats, h2h, verdict } = data

    return (
        <div className="flex flex-col gap-3 w-full max-w-2xl mx-auto">
            <AnalysisSection label="ELO Baseline">
                <EloSection elo={elo} meta={meta} />
            </AnalysisSection>
            <AnalysisSection label="Forma bieżąca">
                <FormSection recentForm={recentForm} meta={meta} />
            </AnalysisSection>
            <AnalysisSection label="Statystyki sezonowe">
                <StatsSection seasonStats={seasonStats} meta={meta} />
            </AnalysisSection>
            <AnalysisSection label="Head to Head">
                <H2HSection h2h={h2h} meta={meta} />
            </AnalysisSection>
            <AnalysisSection label="Korekty">
                <AdjustmentsSection adjustments={verdict.adjustments} />
            </AnalysisSection>
            <AnalysisSection label="Werdykt" defaultOpen>
                <VerdictSection verdict={verdict} meta={meta} />
            </AnalysisSection>
        </div>
    )
}