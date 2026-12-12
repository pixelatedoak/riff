'use client'

import { useEffect, useRef, useState } from 'react'
import type { AnimationEvent } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { LoadingDots } from '@/components/loading-dots'

type ProgressPhase = 'hidden' | 'entering' | 'visible' | 'exiting'
type ProgressState = { sourceRouteKey: string; phase: ProgressPhase; shownAt: number }

export function NavigationProgress() {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const routeKey = `${pathname}?${searchParams.toString()}`
    const [progress, setProgress] = useState<ProgressState | null>(null)
    const fallbackTimer = useRef<number | null>(null)
    const exitTimer = useRef<number | null>(null)

    useEffect(() => {
        if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
        exitTimer.current = null

        if (!progress || progress.sourceRouteKey === routeKey || progress.phase === 'exiting') return

        const remaining = Math.max(0, 380 - (Date.now() - progress.shownAt))
        const sourceRouteKey = progress.sourceRouteKey
        exitTimer.current = window.setTimeout(() => {
            setProgress((current) => current?.sourceRouteKey === sourceRouteKey
                ? { ...current, phase: 'exiting' }
                : current)
        }, remaining)

        return () => {
            if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
        }
    }, [routeKey, progress])

    useEffect(() => {
        function onClick(event: MouseEvent) {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            const target = event.target
            if (!(target instanceof Element)) return
            const link = target.closest('a[href]')
            if (!(link instanceof HTMLAnchorElement) || link.target && link.target !== '_self' || link.hasAttribute('download')) return

            const nextUrl = new URL(link.href, window.location.href)
            if (nextUrl.origin !== window.location.origin) return
            if (nextUrl.pathname === window.location.pathname && nextUrl.search === window.location.search) return

            if (fallbackTimer.current !== null) window.clearTimeout(fallbackTimer.current)
            if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
            setProgress({
                sourceRouteKey: routeKey,
                phase: 'entering',
                shownAt: Date.now(),
            })
            fallbackTimer.current = window.setTimeout(() => {
                setProgress((current) => current?.sourceRouteKey === routeKey && current.phase !== 'exiting'
                    ? { ...current, phase: 'exiting' }
                    : current)
            }, 12000)
        }

        document.addEventListener('click', onClick, true)
        return () => {
            document.removeEventListener('click', onClick, true)
            if (fallbackTimer.current !== null) window.clearTimeout(fallbackTimer.current)
            if (exitTimer.current !== null) window.clearTimeout(exitTimer.current)
        }
    }, [routeKey])

    if (!progress) return null
    const { phase } = progress
    const activeSourceRouteKey = progress.sourceRouteKey

    const transitionClass = phase === 'entering' ? 'riff-route-enter' : phase === 'exiting' ? 'riff-route-exit' : ''

    function finishTransition(event: AnimationEvent<HTMLDivElement>) {
        if (event.currentTarget !== event.target) return
        if (event.animationName === 'riff-route-enter' && phase === 'entering') {
            setProgress((current) => current?.sourceRouteKey === activeSourceRouteKey
                ? { ...current, phase: 'visible' }
                : current)
        }
        if (event.animationName === 'riff-route-exit' && phase === 'exiting') setProgress(null)
    }

    return <>
        <div aria-hidden="true" className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden bg-white/[0.04] ${transitionClass}`}>
            <span className="block h-full w-[38%] rounded-r-full bg-riff-accent shadow-[0_0_12px_rgba(252,211,77,0.55)] motion-safe:animate-[riff-progress_1.1s_ease-in-out_infinite]" />
        </div>
        <div
            aria-hidden={phase === 'exiting'}
            onAnimationEnd={finishTransition}
            className={`pointer-events-none fixed right-4 top-[calc(0.75rem+env(safe-area-inset-top))] z-[101] rounded-full border border-riff-outline bg-riff-surface/90 p-2 shadow-lg backdrop-blur-md ${transitionClass}`}
        >
            <LoadingDots label="Loading page" size="small" className="text-riff-accent" />
        </div>
    </>
}
