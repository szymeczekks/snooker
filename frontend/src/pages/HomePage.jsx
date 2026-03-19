import { useEffect, useState } from 'react'
import AnalyzeForm from '../features/AnalyzeForm'
import { analyze, getUpcomingMatches } from '../services/analyzeApi';
import MatchSelector from '../components/MatchSelector';
import Loader from '../components/Loader';
import MatchInfoCard from '../components/MatchInfoCard';
import AnalysisSection from '../components/AnalysisSection';
import AnalysisResult from '../features/AnalysisResult';

function HomePage() {
	const [matches, setMatches] = useState(null);
	const [isLoading, setIsLoading] = useState(false);
	const [selectedMatch, setSelectedMatch] = useState(null);
	const [isAnalizing, setIsAnalizing] = useState(false);
	const [analysis, setAnalysis] = useState(null);
	useEffect(() => {
		(async () => {
			try {
				setIsLoading(true);
				const upcomingMatches = await getUpcomingMatches();
				setMatches(upcomingMatches);
			} catch (error) {
				console.log(error);
			} finally {
				setIsLoading(false);
			}
		})()
	}, []);

	const onSubmit = async (formData) => {
		try {
			setSelectedMatch(false);
			setIsAnalizing(true);
			console.log(formData);
			const result = await analyze(formData);
			setAnalysis(result.data);
		} catch (err) {
			console.error(err);
		} finally {
			setIsAnalizing(false);
		}
	}
	// return <AnalysisResult data={analysis} />
	if (isLoading) return <Loader text='Szukam nadchodzących meczów' />;
	if (isAnalizing) return <Loader text='Analizuję mecz...' />;
	if (!matches) return <p className="text-sm" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}>
        Brak nadchodzących meczów.
    </p>;
	return (
		<>
			{(!selectedMatch && !analysis) && <MatchSelector matches={matches} onSelect={(match) => setSelectedMatch(match)}/>}
			<div
				style={{
					opacity: selectedMatch ? 1 : 0,
					transform: selectedMatch ? 'translateY(0)' : 'translateY(-8px)',
					transition: 'opacity 0.25s ease, transform 0.25s ease',
					pointerEvents: selectedMatch ? 'auto' : 'none',
				}}
			>
				{selectedMatch && (
					<div className='flex-col gap-4 flex'>
						<AnalyzeForm data={selectedMatch} onSubmit={onSubmit}/>
						<p
							className="text-xs uppercase tracking-wider mx-auto cursor-pointer"
							style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-text)' }}
							onClick={() => setSelectedMatch(null)}
						>← Zmień mecz</p>
					</div>
					
				)}
			</div>
			<div
				style={{
					opacity: analysis ? 1 : 0,
					transform: analysis ? 'translateY(0)' : 'translateY(-8px)',
					transition: 'opacity 0.25s ease, transform 0.25s ease',
					pointerEvents: analysis ? 'auto' : 'none',
				}}
			>
				{analysis && (
					<div className='flex-col gap-4 flex'>
						<AnalysisResult data={analysis} />
					</div>
				)}
			</div>
		</>
	)
}

export default HomePage