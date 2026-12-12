'use client'

import type { ReactNode } from 'react'
import { Icon } from '@/components/icon'
import { scrollExpandedContentIntoView } from '@/lib/scroll'

export function RiffBranchToggle({ count, children, defaultOpen = false }: { count: number; children: ReactNode; defaultOpen?: boolean }) {
    if (count === 0) return null
    return (
        <details
            open={defaultOpen || undefined}
            onToggle={(event) => {
                const details = event.currentTarget
                if (!details.open) return
                window.requestAnimationFrame(() => {
                    if (details.isConnected && details.open) scrollExpandedContentIntoView(details)
                })
            }}
            className="group/branch-toggle mt-3 border-t border-riff-outline pt-3"
        >
            <summary className="flex min-h-9 w-fit cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-xs font-medium text-riff-muted transition hover:bg-riff-surface-2 hover:text-riff-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-riff-accent [&::-webkit-details-marker]:hidden">
                <Icon name="branch" size={14} />
                Show {count} {count === 1 ? 'branch' : 'branches'}
                <Icon name="chevron-right" size={14} className="transition-transform group-open/branch-toggle:rotate-90" />
            </summary>
            <div className="mt-2">{children}</div>
        </details>
    )
}
