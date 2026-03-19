import { useForm } from 'react-hook-form'
import Button from '../components/Button'
import Input from '../components/Input'
import { analyze } from '../services/analyzeApi'
import MatchInfoCard from '../components/MatchInfoCard'
import { useEffect } from 'react'
import { useState } from 'react'
import Loader from '../components/Loader'

function AnalyzeForm({data, onSubmit}) {
    const { handleSubmit, register, control, formState: { errors }, setValue } = useForm();

    useEffect(() => {
        setValue('playerA', `${data.player1.name} ${data.player1.surname}`);
        setValue('playerB', `${data.player2.name} ${data.player2.surname}`);
        setValue('tournament', data.eventName);
        setValue('format', data.format);
        setValue('round', data.roundName);
    },[data]);

    return (
        <div
            className="rounded-2xl p-6 max-w-xl mx-auto w-full"
            style={{
                background: 'var(--color-bg-card)',
                border: '0.5px solid var(--color-border)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
            }}
        >
            <MatchInfoCard match={data} />
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">

                <div className="flex flex-col gap-3">
                    <p
                        className="text-xs uppercase tracking-wider"
                        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}
                    >
                        Kursy bukmacherskie
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                        <Input
                            name="oddsA"
                            placeholder="np. 2.59"
                            type="number"
                            register={register}
                            error={errors.oddsA?.message}
                        />
                        <Input
                            name="oddsB"
                            placeholder="np. 1.46"
                            type="number"
                            register={register}
                            error={errors.oddsB?.message}
                        />
                    </div>
                </div>

                <Button type="submit">
                    Analizuj →
                </Button>

            </form>
        </div>
    )
}

export default AnalyzeForm