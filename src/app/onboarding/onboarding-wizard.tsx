'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { Icon } from '@/components/icon'
import { LoadingDots } from '@/components/loading-dots'
import { createClient } from '@/lib/supabase/client'
import { SignOutButton } from '@/app/signout-button'

const fieldClassName = 'w-full rounded-xl border border-riff-outline bg-riff-surface-low px-3.5 py-3 text-sm text-riff-text outline-none placeholder:text-riff-faint focus:border-riff-accent focus:ring-2 focus:ring-riff-accent/20'

function getErrorMessage(error: unknown) {
    if (error instanceof Error) return error.message
    if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') return error.message
    return ''
}

export function OnboardingWizard({ initialDisplayName, username, initialError = '' }: {
    initialDisplayName: string
    username: string
    initialError?: string
}) {
    const supabase = useMemo(() => createClient(), [])
    const [step, setStep] = useState(1)
    const [displayName, setDisplayName] = useState(initialDisplayName)
    const [bio, setBio] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState(initialError)

    async function saveProfile(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setError('')
        const name = displayName.trim()
        if (!name) {
            setError('Add a display name to continue.')
            return
        }
        if (name.length > 80) {
            setError('Display names can be up to 80 characters.')
            return
        }

        setSaving(true)
        try {
            const { data: { session }, error: authError } = await supabase.auth.getSession()
            if (authError) throw authError
            const user = session?.user
            if (!user) {
                setError('Your session expired. Sign in again to finish setting up your account.')
                return
            }

            const profileFields = {
                username: username || String(user.user_metadata?.username ?? ''),
                full_name: name,
            }
            const profileResult = await supabase.from('profiles').update(profileFields)
                .eq('id', user.id).select('id').maybeSingle()
            if (profileResult.error) throw profileResult.error
            if (!profileResult.data) {
                const insertResult = await supabase.from('profiles').insert({ id: user.id, ...profileFields })
                if (insertResult.error) throw insertResult.error
            }

            if (bio.trim()) {
                const detailsResult = await supabase.from('profile_details').upsert({
                    user_id: user.id,
                    description: bio.trim(),
                }, { onConflict: 'user_id' })
                if (detailsResult.error) throw detailsResult.error
            }

            setStep(3)
        } catch (saveError) {
            const message = getErrorMessage(saveError)
            setError(message ? `Could not save your profile: ${message}` : 'Could not save your profile. Try again.')
        } finally {
            setSaving(false)
        }
    }

    async function finish(destination: '/create' | '/explore') {
        setSaving(true)
        setError('')
        try {
            const { error: updateError } = await supabase.auth.updateUser({
                data: { needs_onboarding: false },
            })
            if (updateError) throw updateError
            const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession()
            if (refreshError) throw refreshError
            if (!refreshed.session) throw new Error('Your session expired. Sign in again to finish setup.')
            if (refreshed.session.user.user_metadata?.needs_onboarding === true) {
                throw new Error('Your setup status has not updated yet. Please try again.')
            }
            window.location.replace(destination)
        } catch (finishError) {
            const message = getErrorMessage(finishError)
            setError(message ? `Your profile is ready, but setup could not finish: ${message}` : 'Could not finish setup. Try again.')
        } finally {
            setSaving(false)
        }
    }

    return <section aria-label="Riff setup" className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold tracking-tight text-riff-text">
                <Icon name="branch" size={18} className="text-riff-accent" />
                Riff
            </span>
            <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-riff-muted">Step {step} of 3</span>
                <SignOutButton />
            </div>
        </div>
        <div className="mb-7 flex gap-2" aria-hidden="true">
            {[1, 2, 3].map((number) => <span key={number} className={`h-1 flex-1 rounded-full ${number <= step ? 'bg-riff-accent' : 'bg-riff-outline'}`} />)}
        </div>

        <div className="rounded-card border border-riff-outline bg-riff-surface p-5 shadow-[0_24px_90px_rgba(0,0,0,0.25)] sm:p-8">
            {step === 1 && <>
                <p className="riff-overline">A quick start</p>
                <h1 className="riff-page-heading mt-2 text-3xl">Welcome to Riff.</h1>
                <p className="mt-3 text-sm leading-6 text-riff-muted">Start with an idea and let people take it in new directions. A Riff can grow into a thread of branches; a Black Riff is a standalone post.</p>
                <div className="mt-6 rounded-xl border border-riff-accent/15 bg-riff-accent/[0.05] p-4">
                    <p className="text-sm font-medium text-riff-text">You don’t need a perfect prompt.</p>
                    <p className="mt-1 text-sm leading-6 text-riff-muted">Share a thought, question, or possibility. Others can add their own take as a branch.</p>
                </div>
                <button type="button" onClick={() => { setError(''); setStep(2) }} className="mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-riff-accent px-4 text-sm font-semibold text-riff-accent-ink transition hover:bg-riff-accent-hover">
                    Set up your profile <Icon name="chevron-right" size={16} />
                </button>
            </>}

            {step === 2 && <>
                <p className="riff-overline">Your profile</p>
                <h1 className="riff-page-heading mt-2 text-3xl">What should we call you?</h1>
                <p className="mt-2 text-sm leading-6 text-riff-muted">Your username is <span className="font-medium text-riff-text">@{username}</span>. Add a display name so people can recognize you.</p>
                <form onSubmit={saveProfile} className="mt-6 space-y-4">
                    <label className="block text-sm font-medium text-riff-text">
                        Display name <span className="text-riff-accent">*</span>
                        <input autoFocus value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={80} autoComplete="name" placeholder="Your name" className={`${fieldClassName} mt-2`} />
                    </label>
                    <label className="block text-sm font-medium text-riff-text">
                        A little about you <span className="font-normal text-riff-muted">(optional)</span>
                        <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={280} rows={3} placeholder="What are you interested in?" className={`${fieldClassName} mt-2 resize-y`} />
                        <span className="mt-1 block text-right text-xs text-riff-faint">{bio.length}/280</span>
                    </label>
                    <p className="text-xs leading-5 text-riff-muted">You can add a profile photo and change your details any time.</p>
                    {error && <p role="alert" className="rounded-lg border border-rose-200/15 bg-rose-200/[0.04] px-3 py-2 text-sm text-rose-100">{error}</p>}
                    <div className="flex gap-2 pt-2">
                        <button type="button" disabled={saving} onClick={() => { setError(''); setStep(1) }} className="min-h-11 rounded-xl border border-riff-outline px-4 text-sm font-medium text-riff-muted transition hover:bg-riff-surface-2 disabled:opacity-50">Back</button>
                        <button type="submit" disabled={saving} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-riff-accent px-4 text-sm font-semibold text-riff-accent-ink transition hover:bg-riff-accent-hover disabled:opacity-60">
                            {saving ? <>Saving <LoadingDots inline /></> : <>Continue <Icon name="chevron-right" size={16} /></>}
                        </button>
                    </div>
                </form>
            </>}

            {step === 3 && <>
                <p className="riff-overline">You’re all set</p>
                <h1 className="riff-page-heading mt-2 text-3xl">Ready to make your first Riff?</h1>
                <p className="mt-3 text-sm leading-6 text-riff-muted">Share something you’re curious about, working on, or still figuring out. People can branch off and add their own direction.</p>
                {error && <p role="alert" className="mt-5 rounded-lg border border-rose-200/15 bg-rose-200/[0.04] px-3 py-2 text-sm text-rose-100">{error}</p>}
                <button type="button" disabled={saving} onClick={() => void finish('/create')} className="mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-riff-accent px-4 text-sm font-semibold text-riff-accent-ink transition hover:bg-riff-accent-hover disabled:opacity-60">
                    {saving ? <>Finishing setup <LoadingDots inline /></> : <>Start a Riff <Icon name="plus" size={16} /></>}
                </button>
                <button type="button" disabled={saving} onClick={() => void finish('/explore')} className="mt-2 min-h-11 w-full rounded-xl border border-riff-outline px-4 text-sm font-medium text-riff-muted transition hover:bg-riff-surface-2 hover:text-riff-text disabled:opacity-60">Explore first</button>
            </>}
        </div>
        {step > 1 && step < 3 && error && <p role="alert" className="sr-only">{error}</p>}
    </section>
}
