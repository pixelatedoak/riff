'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LoadingDots } from '@/components/loading-dots'

export function SignOutButton() {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const router = useRouter()
    const supabase = createClient()

    async function signOut() {
        setLoading(true)
        setError('')

        try {
            const { error } = await supabase.auth.signOut()
            if (error) {
                setError('Could not sign out. Please try again.')
                setLoading(false)
                return
            }

            router.replace('/auth/login')
            router.refresh()
        } catch {
            setError('Could not reach the sign-out service. Check your connection and try again.')
            setLoading(false)
        }
    }

    return (
        <div className="relative flex justify-center">
            <button
                type="button"
                onClick={signOut}
                disabled={loading}
                className="rounded-lg border border-riff-outline px-3 py-2 text-sm font-medium text-riff-muted transition hover:bg-riff-surface-2 hover:text-riff-text disabled:cursor-wait disabled:opacity-50"
            >
                {loading ? <>Signing out <LoadingDots inline /></> : 'Sign out'}
            </button>
            {error && <p role="alert" className="absolute bottom-full right-0 mb-2 w-52 rounded-lg border border-rose-300/20 bg-riff-surface-2 p-2 text-xs text-rose-200 shadow-lg">{error}</p>}
        </div>
    )
}
