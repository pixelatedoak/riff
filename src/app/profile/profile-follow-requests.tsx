'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LoadingDots } from '@/components/loading-dots'

type FollowRequest = {
    follower_id: string
    username: string | null
    full_name: string | null
    avatar_url: string | null
}

export function ProfileFollowRequests({ profileId }: { profileId: string }) {
    const supabase = useMemo(() => createClient(), [])
    const router = useRouter()
    const [requests, setRequests] = useState<FollowRequest[]>([])
    const [loaded, setLoaded] = useState(false)
    const [busyId, setBusyId] = useState<string | null>(null)
    const [error, setError] = useState('')

    const fetchRequests = useCallback(async () => {
        const { data: rows, error: requestError } = await supabase
            .from('riff_follows')
            .select('follower_id')
            .eq('followed_id', profileId)
            .eq('status', 'pending')
            .order('created_at', { ascending: true })
        if (requestError) {
            return { requests: null, error: 'Could not load follow requests. Check the profile visibility SQL setup and try again.' }
        }

        const ids = (rows ?? []).map((row) => row.follower_id)
        const { data: profiles, error: profilesError } = ids.length
            ? await supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', ids)
            : { data: [], error: null }
        if (profilesError) {
            return { requests: null, error: 'Could not load the requesters’ profiles. Try again.' }
        }

        const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]))
        const requests = ids.flatMap((id) => {
            const profile = profileById.get(id)
            return profile ? [{
                follower_id: id,
                username: profile.username,
                full_name: profile.full_name,
                avatar_url: profile.avatar_url,
            }] : []
        })
        return { requests, error: '' }
    }, [profileId, supabase])

    const loadRequests = useCallback(async () => {
        try {
            const result = await fetchRequests()
            setError(result.error)
            if (result.requests) setRequests(result.requests)
        } catch {
            setError('Could not load follow requests. Try again.')
        } finally {
            setLoaded(true)
        }
    }, [fetchRequests])

    useEffect(() => {
        let active = true
        void fetchRequests().then((result) => {
            if (!active) return
            setError(result.error)
            if (result.requests) setRequests(result.requests)
            setLoaded(true)
        }).catch(() => {
            if (!active) return
            setError('Could not load follow requests. Try again.')
            setLoaded(true)
        })
        return () => { active = false }
    }, [fetchRequests])

    async function respond(request: FollowRequest, approve: boolean) {
        if (busyId) return
        setBusyId(request.follower_id)
        setError('')
        try {
            const result = approve
                ? await supabase.from('riff_follows').update({ status: 'accepted' }).eq('follower_id', request.follower_id).eq('followed_id', profileId).eq('status', 'pending').select('follower_id').maybeSingle()
                : await supabase.from('riff_follows').delete().eq('follower_id', request.follower_id).eq('followed_id', profileId).eq('status', 'pending').select('follower_id').maybeSingle()
            if (result.error) throw result.error
            if (!result.data) {
                setError('That request is no longer pending. Refresh the list and try again.')
                await loadRequests()
                return
            }
            setRequests((current) => current.filter((entry) => entry.follower_id !== request.follower_id))
            if (approve) router.refresh()
        } catch {
            setError(`Could not ${approve ? 'approve' : 'decline'} this request. Try again.`)
        } finally {
            setBusyId(null)
        }
    }

    if (!loaded || (!requests.length && !error)) return null

    return <section aria-label="Follow requests" className="mb-5 rounded-card border border-riff-outline bg-riff-surface p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
            <div>
                <h2 className="text-sm font-semibold text-riff-text">Follow requests{requests.length ? ` · ${requests.length}` : ''}</h2>
                <p className="mt-1 text-xs text-riff-muted">Approve people to let them see your profile and posts.</p>
            </div>
            <button type="button" onClick={() => void loadRequests()} className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-riff-accent-soft hover:bg-riff-surface-2">Refresh</button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-rose-200">{error}</p>}
        {requests.length > 0 && <ul className="mt-3 divide-y divide-riff-outline">
            {requests.map((request) => {
                const name = request.full_name || (request.username ? `@${request.username}` : 'Riff user')
                return <li key={request.follower_id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-riff-surface-3 text-xs font-semibold text-riff-accent">
                        {request.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={request.avatar_url} alt="" className="size-full object-cover" />
                        ) : name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                        {request.username ? <Link href={`/u/${encodeURIComponent(request.username)}`} className="block truncate text-sm font-medium text-riff-text hover:text-riff-accent-soft">{name}</Link> : <span className="block truncate text-sm font-medium text-riff-text">{name}</span>}
                        {request.username && <span className="block truncate text-xs text-riff-muted">@{request.username}</span>}
                    </span>
                    <div className="flex shrink-0 gap-2">
                        <button type="button" disabled={busyId !== null} onClick={() => void respond(request, false)} className="rounded-full border border-riff-outline px-3 py-2 text-xs font-medium text-riff-muted hover:bg-riff-surface-2 disabled:opacity-50">Decline</button>
                        <button type="button" disabled={busyId !== null} onClick={() => void respond(request, true)} className="rounded-full border border-riff-accent/25 bg-riff-accent/[0.08] px-3 py-2 text-xs font-medium text-riff-accent-soft hover:bg-riff-accent/[0.14] disabled:opacity-50">{busyId === request.follower_id ? <LoadingDots inline /> : 'Approve'}</button>
                    </div>
                </li>
            })}
        </ul>}
    </section>
}
