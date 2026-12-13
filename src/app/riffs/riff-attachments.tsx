'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { RiffAttachment } from '@/lib/riffs/types'
import { Icon } from '@/components/icon'
import { Button } from '@/components/ui/button'
import { getRiffMediaFilter } from '@/lib/riffs/media-editing'
import { createClient } from '@/lib/supabase/client'
import { LoadingDots } from '@/components/loading-dots'

function readableSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function DownloadLink({ file }: { file: RiffAttachment }) {
    const isGiphy = file.mime_type === 'application/x-giphy'
    if (!file.public_url) return null
    const url = isGiphy
        ? file.public_url
        : `${file.public_url}${file.public_url.includes('?') ? '&' : '?'}download=${encodeURIComponent(file.filename)}`
    return <DropdownMenu.Item asChild>
        <a
            href={url}
            target={isGiphy ? '_blank' : undefined}
            rel={isGiphy ? 'noreferrer' : undefined}
            className="flex cursor-pointer items-center rounded-lg px-3 py-2 text-sm text-riff-text outline-none transition data-[highlighted]:bg-riff-surface-3"
        >{isGiphy ? 'Open on GIPHY' : 'Download'}</a>
    </DropdownMenu.Item>
}

function FileDetails({ file, actions, compact = false }: { file: RiffAttachment; actions?: React.ReactNode; compact?: boolean }) {
    const isGiphy = file.mime_type === 'application/x-giphy'
    return <div className={`flex items-center gap-3 ${compact ? 'border-t border-riff-outline px-3 py-1' : 'px-3.5 py-3'}`}>
        {!compact && <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-riff-surface-2 text-riff-accent" aria-hidden="true"><Icon name={file.mime_type.startsWith('image/') || isGiphy ? 'image' : 'file'} /></div>}
        <div className="min-w-0 flex-1">
            <p className={compact ? 'truncate text-xs text-riff-faint' : 'truncate text-sm font-medium text-riff-text'}>{file.filename}</p>
            {!compact && <p className="mt-0.5 text-[11px] text-riff-muted">{isGiphy ? 'GIF · hosted by GIPHY' : `${file.mime_type || 'Unknown type'} · ${readableSize(file.byte_size)}`}</p>}
        </div>
        {actions}
        {file.public_url && <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
                <button type="button" aria-label={`More options for ${file.filename}`} className={`inline-flex shrink-0 items-center justify-center rounded-lg text-riff-muted transition hover:bg-riff-surface-2 hover:text-riff-text focus-visible:outline-2 focus-visible:outline-riff-accent ${compact ? 'size-7' : 'size-9'}`}>
                    <Icon name="more" size={18} />
                </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={8} className="z-[70] min-w-36 rounded-xl border border-riff-outline bg-riff-surface p-1.5 shadow-xl">
                    <DownloadLink file={file} />
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>}
    </div>
}

function MediaCarousel({ files, prioritizeFirst = false }: { files: RiffAttachment[]; prioritizeFirst?: boolean }) {
    const [activeIndex, setActiveIndex] = useState(0)
    const pointerStart = useRef<{ x: number; y: number } | null>(null)
    const file = files[activeIndex]
    const isVideo = file.mime_type.toLowerCase().startsWith('video/')
    const isGiphy = file.mime_type === 'application/x-giphy'
    const giphyId = file.storage_path.startsWith('external:giphy:') ? file.storage_path.split(':').at(-1) ?? '' : ''
    const step = (direction: -1 | 1) => setActiveIndex((current) => Math.max(0, Math.min(files.length - 1, current + direction)))

    return <section aria-label="Post media" className="overflow-hidden rounded-card border border-riff-outline bg-riff-surface-low">
        <div
            className="relative flex touch-pan-y select-none items-center justify-center overflow-hidden bg-transparent"
            onKeyDown={(event) => {
                if (files.length < 2) return
                if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1) }
                if (event.key === 'ArrowRight') { event.preventDefault(); step(1) }
            }}
            onPointerDown={(event) => { pointerStart.current = { x: event.clientX, y: event.clientY } }}
            onPointerUp={(event) => {
                if (pointerStart.current === null || files.length < 2) return
                const deltaX = event.clientX - pointerStart.current.x
                const deltaY = event.clientY - pointerStart.current.y
                if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
                    event.preventDefault()
                    step(deltaX < 0 ? 1 : -1)
                }
                pointerStart.current = null
            }}
            onPointerCancel={() => { pointerStart.current = null }}
            tabIndex={files.length > 1 ? 0 : undefined}
            aria-roledescription={files.length > 1 ? 'carousel' : undefined}
            aria-label={files.length > 1 ? `Media ${activeIndex + 1} of ${files.length}. Use arrow keys to change slides.` : file.filename}
        >
            {isGiphy && giphyId ? <div className="relative aspect-video w-full bg-black"><iframe key={file.id} src={`https://giphy.com/embed/${encodeURIComponent(giphyId)}`} title="GIF via GIPHY" allow="autoplay; encrypted-media" allowFullScreen loading="lazy" className="absolute inset-0 size-full border-0" /></div> : isVideo ? <video key={file.id} src={file.public_url} controls playsInline preload="metadata" className="block h-auto w-full" /> : <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img key={file.id} src={file.public_url} alt={file.filename} loading={prioritizeFirst && activeIndex === 0 ? 'eager' : 'lazy'} fetchPriority={prioritizeFirst && activeIndex === 0 ? 'high' : 'auto'} decoding="async" draggable={false} style={{ filter: getRiffMediaFilter(file.media_filter) }} className="block h-auto w-full" />
                {file.sticker && <span aria-label={`Sticker ${file.sticker}`} className="absolute bottom-4 right-4 select-none text-5xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">{file.sticker}</span>}
            </>}
            {files.length > 1 && <>
                <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium tabular-nums text-white" aria-live="polite">{activeIndex + 1} / {files.length}</span>
                {activeIndex > 0 && <button type="button" aria-label="Previous media" onClick={() => step(-1)} className="absolute left-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white shadow-lg backdrop-blur transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-riff-accent sm:left-3 sm:size-8"><Icon name="chevron-right" size={15} className="rotate-180" /></button>}
                {activeIndex < files.length - 1 && <button type="button" aria-label="Next media" onClick={() => step(1)} className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white shadow-lg backdrop-blur transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-riff-accent sm:right-3 sm:size-8"><Icon name="chevron-right" size={15} /></button>}
            </>}
        </div>
        {isGiphy && <a href="https://giphy.com" target="_blank" rel="noreferrer" className="block border-b border-riff-outline px-3 py-1.5 text-right text-[10px] font-semibold text-riff-muted hover:text-riff-text">Powered by GIPHY</a>}
        {files.length > 1 && <div className="flex items-center justify-center gap-1.5 border-b border-riff-outline px-3 py-2.5" aria-label="Choose media slide">
            {files.map((entry, index) => <button key={entry.id} type="button" aria-label={`Show media ${index + 1}`} aria-current={index === activeIndex ? 'true' : undefined} onClick={() => setActiveIndex(index)} className={`size-1.5 rounded-full transition ${index === activeIndex ? 'bg-riff-accent ring-2 ring-riff-accent/20' : 'bg-riff-muted/50 hover:bg-riff-muted'}`} />)}
        </div>}
        <FileDetails file={file} compact />
    </section>
}

function OtherAttachment({ file, expanded, toggleExpanded }: { file: RiffAttachment; expanded: boolean; toggleExpanded: () => void }) {
    const type = file.mime_type.toLowerCase()
    const showPreview = (type.startsWith('video/') || type.startsWith('audio/') || type === 'application/pdf' || (type.startsWith('text/') && type !== 'text/html'))

    return <section className="overflow-hidden rounded-card border border-riff-outline bg-riff-surface-low">
        {showPreview && type.startsWith('video/') && <video src={file.public_url} controls preload="metadata" className="max-h-[34rem] w-full bg-black" />}
        {showPreview && type.startsWith('audio/') && <audio src={file.public_url} controls preload="metadata" className="w-full px-4 py-5" />}
        {showPreview && type === 'application/pdf' && <iframe src={file.public_url} title={file.filename} sandbox="" className="h-[min(70vh,42rem)] w-full bg-white" />}
        {showPreview && type.startsWith('text/') && type !== 'text/html' && <iframe src={file.public_url} title={file.filename} sandbox="" className="h-64 w-full bg-white" />}
        {type === 'text/html' && expanded && <iframe src={file.public_url} title={file.filename} sandbox="" className="h-72 w-full bg-white" />}
        <FileDetails file={file} compact={showPreview || (type === 'text/html' && expanded)} actions={<>
            {type === 'text/html' && <Button variant="ghost" size="compact" type="button" onClick={toggleExpanded}>{expanded ? 'Hide preview' : 'Preview'}</Button>}
            {(type === 'application/pdf' || type === 'image/svg+xml') && <a href={file.public_url} target="_blank" rel="noreferrer" className="rounded-lg px-2.5 py-2 text-xs text-riff-muted hover:bg-riff-surface-2 hover:text-riff-text">Open</a>}
        </>} />
    </section>
}

export function RiffAttachments({ attachments, prioritizeFirst = false }: { attachments: RiffAttachment[]; prioritizeFirst?: boolean }) {
    const [expanded, setExpanded] = useState<Record<string, boolean>>({})
    const [signedResult, setSignedResult] = useState<{ key: string; urls: Record<string, string> } | null>(null)
    const [signingFailure, setSigningFailure] = useState<{ key: string; message: string } | null>(null)
    const supabase = useMemo(() => createClient(), [])
    const mediaContainerRef = useRef<HTMLDivElement>(null)
    const [nearViewport, setNearViewport] = useState(false)
    const storedFiles = useMemo(() => attachments.filter((file) => !file.storage_path.startsWith('external:')), [attachments])
    const storageKey = storedFiles.map((file) => `${file.id}:${file.storage_path}`).join('|')

    useEffect(() => {
        if (!storedFiles.length) return
        const container = mediaContainerRef.current
        if (!container) return
        if (typeof IntersectionObserver === 'undefined') {
            const frame = requestAnimationFrame(() => setNearViewport(true))
            return () => cancelAnimationFrame(frame)
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting) return
            setNearViewport(true)
            observer.disconnect()
        }, { rootMargin: '500px 0px' })
        observer.observe(container)
        return () => observer.disconnect()
    }, [storedFiles.length])

    useEffect(() => {
        let active = true
        if (!storedFiles.length || !nearViewport) return () => { active = false }
        void Promise.all(storedFiles.map(async (file) => {
            const { data, error } = await supabase.storage.from('riff-files').createSignedUrl(file.storage_path, 60 * 60)
            if (error) throw error
            return [file.id, data.signedUrl] as const
        })).then((entries) => {
            if (active) setSignedResult({ key: storageKey, urls: Object.fromEntries(entries) })
        }).catch(() => {
            if (active) setSigningFailure({ key: storageKey, message: 'Could not securely load Riff media. Refresh the page and try again.' })
        })
        return () => { active = false }
    }, [nearViewport, storageKey, storedFiles, supabase])

    if (attachments.length === 0) return null
    if (storedFiles.length > 0 && !nearViewport) {
        return <div ref={mediaContainerRef} className="mt-4 min-h-12" aria-hidden="true" />
    }
    const signedUrls = signedResult?.key === storageKey ? signedResult.urls : {}
    const signingError = signingFailure?.key === storageKey ? signingFailure.message : ''
    const signing = storedFiles.length > 0 && !signingError && storedFiles.some((file) => !signedUrls[file.id])
    const ordered = [...attachments].map((file) => ({
        ...file,
        public_url: file.storage_path.startsWith('external:') ? file.public_url : signedUrls[file.id] ?? '',
    })).sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
    if (signing || (storedFiles.length > 0 && !signingError && storedFiles.some((file) => !signedUrls[file.id]))) {
        return <div ref={mediaContainerRef} role="status" className="mt-4 flex justify-center py-4"><LoadingDots label="Loading media securely" className="text-riff-accent" /></div>
    }
    if (signingError) return <p role="alert" className="mt-4 rounded-xl border border-rose-200/15 bg-rose-200/[0.04] px-4 py-3 text-sm text-rose-100">{signingError}</p>
    const slides = ordered.filter((file) => {
        const type = file.mime_type.toLowerCase()
        return (type.startsWith('image/') && type !== 'image/svg+xml') || type.startsWith('video/') || type === 'application/x-giphy'
    })
    const otherFiles = ordered.filter((file) => !slides.includes(file))

    return <div ref={mediaContainerRef} className="mt-4 space-y-3">
        {slides.length > 0 && <MediaCarousel files={slides} prioritizeFirst={prioritizeFirst} />}
        {otherFiles.map((file) => <OtherAttachment key={file.id} file={file} expanded={Boolean(expanded[file.id])} toggleExpanded={() => setExpanded((current) => ({ ...current, [file.id]: !current[file.id] }))} />)}
    </div>
}
