'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { LoadingDots } from '@/components/loading-dots'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function FollowProfileButton({ profileId, isPrivate }: { profileId: string; isPrivate: boolean }) {
    const supabase = useMemo(() => createClient(), [])
    const router = useRouter()
    const [userId, setUserId] = useState<string | null>(null)
    const [followState, setFollowState] = useState<'none' | 'following' | 'requested'>('none')
    const [status, setStatus] = useState<'checking' | 'ready' | 'error'>('checking')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        let current = true
        void (async () => {
            try {
                const { data, error: authError } = await supabase.auth.getSession()
                if (authError) throw authError
                const id = data.session?.user.id ?? null
                if (!current) return
                setUserId(id)
                if (id && id !== profileId) {
                    const { data: row, error } = await supabase.from('riff_follows').select('status').eq('follower_id', id).eq('followed_id', profileId).maybeSingle()
                    if (error) throw error
                    if (current) setFollowState(row?.status === 'accepted' ? 'following' : row?.status === 'pending' ? 'requested' : 'none')
                }
                if (current) setStatus('ready')
            } catch {
                if (current) {
                    setError('Could not verify follow status. Refresh the page and try again.')
                    setStatus('error')
                }
            }
        })()
        return () => { current = false }
    }, [profileId, supabase])

    async function toggle() {
        if (!userId || userId === profileId) return
        setBusy(true)
        setError('')
        try {
            const removing = followState !== 'none'
            const result = removing
                ? await supabase.from('riff_follows').delete().eq('follower_id', userId).eq('followed_id', profileId).eq('status', followState === 'following' ? 'accepted' : 'pending')
                : await supabase.from('riff_follows').insert({ follower_id: userId, followed_id: profileId, status: isPrivate ? 'pending' : 'accepted' })
            if (result.error?.code === '23505' && !removing) {
                const { data: row, error: statusError } = await supabase.from('riff_follows').select('status').eq('follower_id', userId).eq('followed_id', profileId).maybeSingle()
                if (statusError) throw statusError
                setFollowState(row?.status === 'accepted' ? 'following' : row?.status === 'pending' ? 'requested' : 'none')
                router.refresh()
            } else if (result.error) {
                setError(result.error.message)
            } else {
                setFollowState(removing ? 'none' : isPrivate ? 'requested' : 'following')
                if (!isPrivate && !removing) window.dispatchEvent(new Event('riff:notifications-updated'))
                router.refresh()
            }
        } catch {
            setError('Could not update the follow. Check your connection and try again.')
        } finally {
            setBusy(false)
        }
    }

    return <div className="flex flex-col items-end">
        {userId === profileId ? <span className="rounded-full border border-white/10 px-3 py-2 text-xs text-zinc-500">Your profile</span> : status === 'checking' ? <span role="status" className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-500">Checking <LoadingDots inline /></span> : status === 'error' ? <span role="status" className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-500">Follow status unavailable</span> : userId ? <button type="button" disabled={busy} aria-pressed={followState !== 'none'} onClick={() => void toggle()} className="rounded-full border border-riff-accent/20 bg-riff-accent/[0.07] px-4 py-2 text-sm font-medium text-riff-accent-soft hover:bg-riff-accent/[0.12] disabled:opacity-50">{busy ? <>Saving <LoadingDots inline /></> : followState === 'following' ? 'Following' : followState === 'requested' ? 'Requested · cancel' : isPrivate ? 'Request to follow' : 'Follow'}</button> : <Link href="/auth/login" className="rounded-full border border-riff-accent/20 px-4 py-2 text-sm text-riff-accent-soft hover:bg-riff-accent/[0.07]">Sign in to follow</Link>}
        {error && <span role="alert" className="mt-1 max-w-48 text-right text-xs text-rose-200">{error}</span>}
    </div>
}
