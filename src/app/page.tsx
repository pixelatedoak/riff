import { BottomNavigation } from '@/app/bottom-navigation'
import { RiffTree } from '@/app/riffs/riff-tree'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import type { RiffAuthor, RiffRecord } from '@/lib/riffs/types'
import { PwaInstallPrompt } from '@/app/pwa-install-prompt'
import Image from 'next/image'
import { Icon } from '@/components/icon'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { LandingPage } from '@/app/landing-page'

export default async function Home({ searchParams }: { searchParams: Promise<{ feed?: string | string[]; before?: string | string[]; beforeId?: string | string[] }> }) {
    const supabase = await createClient()
    const user = await getCurrentUser(supabase)
    if (!user) return <LandingPage />

    const params = await searchParams
    const feedMode = (Array.isArray(params.feed) ? params.feed[0] : params.feed) === 'following' ? 'following' : 'latest'
    const before = Array.isArray(params.before) ? params.before[0] : params.before
    const beforeId = Array.isArray(params.beforeId) ? params.beforeId[0] : params.beforeId
    const validBefore = before && !Number.isNaN(Date.parse(before)) ? new Date(before).toISOString() : null
    const validBeforeId = beforeId && /^[0-9a-f-]{36}$/i.test(beforeId) ? beforeId : null

    let followedIds: string[] = []
    let followingError: string | null = null
    if (feedMode === 'following') {
        const { data: follows, error: followError } = await supabase.from('riff_follows').select('followed_id').eq('follower_id', user.id).eq('status', 'accepted')
        if (followError) { followedIds = []; followingError = followError.message }
        else followedIds = [...new Set((follows ?? []).map((follow) => follow.followed_id))]
    }

    const rootQuery = async (authors?: string[]) => {
        let query = supabase.from('riffs')
            .select('id, author_id, parent_riff_id, root_riff_id, kind, content, created_at, comments_enabled, allow_branches, deleted_at')
            .is('parent_riff_id', null)
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .limit(20)
        if (authors) query = query.in('author_id', authors)
        if (validBefore && validBeforeId) query = query.or(`created_at.lt.${validBefore},and(created_at.eq.${validBefore},id.lt.${validBeforeId})`)
        else if (validBefore) query = query.lt('created_at', validBefore)
        return query
    }

    const { data: rootData, error: rootError } = feedMode === 'following' && followedIds.length === 0
        ? { data: [], error: null }
        : await rootQuery(feedMode === 'following' ? followedIds : undefined)

    const roots = (rootData ?? []) as RiffRecord[]
    const rootIds = roots.map((riff) => riff.id)
    const { data: riffData, error: branchError } = rootIds.length > 0
        ? await supabase
            .from('riffs')
            .select('id, author_id, parent_riff_id, root_riff_id, kind, content, created_at, comments_enabled, allow_branches, deleted_at')
            .in('root_riff_id', rootIds)
            .is('deleted_at', null)
            .order('created_at', { ascending: true })
            .limit(500)
        : { data: [], error: null }

    const riffMap = new Map<string, RiffRecord>()
    for (const riff of [...roots, ...(riffData ?? [])] as RiffRecord[]) riffMap.set(riff.id, riff)
    const riffs = [...riffMap.values()]
    const authorIds = [...new Set(riffs.map((riff) => riff.author_id))]
    const [authorResult, attachmentResult] = await Promise.all([
        authorIds.length > 0
            ? supabase.from('profiles').select('id, username, full_name, avatar_url').in('id', authorIds)
            : Promise.resolve({ data: [], error: null }),
        riffs.length > 0
            ? supabase.from('riff_attachments').select('id, riff_id, filename, storage_path, public_url, mime_type, byte_size, media_filter, sticker, sort_order').in('riff_id', riffs.map((riff) => riff.id)).order('sort_order', { ascending: true }).order('created_at', { ascending: true })
            : Promise.resolve({ data: [], error: null }),
    ])
    const { data: authorData, error: authorError } = authorResult
    const { data: attachmentData, error: attachmentError } = attachmentResult
    const authors = (authorData ?? []) as RiffAuthor[]
    const rootCount = roots.length
    const riffError = rootError ?? branchError ?? authorError ?? attachmentError ?? (followingError ? { message: followingError } : null)

    return (
        <main className="min-h-dvh bg-riff-bg pb-[calc(6rem+env(safe-area-inset-bottom))] text-riff-text">
            <div className="mx-auto max-w-6xl px-4 pb-8 pt-7 sm:px-6 sm:pt-10">
                <div className="mx-auto max-w-3xl lg:max-w-4xl">
                    <section aria-labelledby="feed-title" className="min-w-0">
                        <header className="mb-6 flex items-end justify-between gap-4 border-b border-riff-outline pb-5 sm:mb-7 sm:pb-6">
                            <div>
                                <p className="riff-overline">Your feed</p>
                                <h1 id="feed-title" className="mt-2 flex items-center gap-2 text-3xl font-semibold tracking-[-0.035em] text-riff-text sm:text-4xl"><Image src="/icons/riff-icon-remake-192.png" width={36} height={36} alt="" className="size-8 rounded-lg sm:size-9" />Riff</h1>
                                <p className="mt-1 text-sm text-riff-muted">One spark. Many directions.</p>
                            </div>
                            <Link href="/create" className={cn(buttonVariants({ size: 'compact' }), 'hidden shrink-0 sm:inline-flex')}><Icon name="plus" size={16} />Start a Riff</Link>
                        </header>

                        <div className="mb-5 lg:hidden"><PwaInstallPrompt /></div>

                        <div className="mb-4 flex items-center justify-between gap-3">
                            <nav aria-label="Feed filter" className="inline-flex items-center gap-1 rounded-xl border border-riff-outline bg-riff-surface-low/70 p-1">
                                <Link href="/" aria-current={feedMode === 'latest' ? 'page' : undefined} className={`min-h-9 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${feedMode === 'latest' ? 'bg-riff-surface-3 text-riff-text shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]' : 'text-riff-muted hover:bg-white/[0.04] hover:text-riff-text'}`}>Latest</Link>
                                <Link href="/?feed=following" aria-current={feedMode === 'following' ? 'page' : undefined} className={`min-h-9 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${feedMode === 'following' ? 'bg-riff-surface-3 text-riff-text shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]' : 'text-riff-muted hover:bg-white/[0.04] hover:text-riff-text'}`}>Following</Link>
                            </nav>
                            <span className="text-xs text-riff-faint">{rootCount} {rootCount === 1 ? 'Riff' : 'Riffs'}</span>
                        </div>

                        {riffError ? (
                            <Card role="alert" className="border-rose-200/15 bg-rose-200/[0.04] p-4 text-sm leading-6 text-rose-100">Couldn’t load the feed. {riffError.message} Check the Riff database setup in Supabase.</Card>
                        ) : riffs.length > 0 ? (
                            <div><RiffTree riffs={riffs} authors={authors} attachments={attachmentData ?? []} /></div>
                        ) : (
                            <Card className="flex min-h-72 flex-col items-center justify-center overflow-hidden px-6 py-10 text-center sm:px-10">
                                <Image src={feedMode === 'following' ? '/assets/community.svg' : '/assets/empty-feed.svg'} width={128} height={96} alt="" className="mb-3 h-24 w-32 object-contain" />
                                <p className="riff-overline">Make the first move</p>
                                <h3 className="mt-2 text-xl font-semibold tracking-tight text-riff-text">{feedMode === 'following' ? 'Your next idea is waiting' : 'Every good thread starts somewhere'}</h3>
                                <p className="mt-2 max-w-md text-sm leading-6 text-riff-muted">{feedMode === 'following' ? 'Find people to follow, or start a Riff of your own and invite someone to branch from it.' : 'Share a thought that’s still in progress. Someone else can take it somewhere you didn’t expect.'}</p>
                                <div className="mt-6 flex flex-wrap justify-center gap-2">
                                    <Link href="/create" className={cn(buttonVariants({ size: 'compact' }), 'min-h-10 rounded-xl px-4')}><Icon name="plus" size={15} />Start a Riff</Link>
                                    <Link href="/explore" className={cn(buttonVariants({ variant: 'secondary', size: 'compact' }), 'min-h-10 rounded-xl px-4')}><Icon name="explore" size={15} />{feedMode === 'following' ? 'Find people and ideas' : 'Explore ideas'}</Link>
                                </div>
                            </Card>
                        )}

                        {!riffError && roots.length === 20 && <div className="mt-6 flex justify-center"><Link href={`/?${feedMode === 'following' ? 'feed=following&' : ''}before=${encodeURIComponent(roots[roots.length - 1].created_at)}&beforeId=${roots[roots.length - 1].id}`} className={buttonVariants({ variant: 'secondary', size: 'compact' })}>Load older Riffs</Link></div>}
                    </section>
                </div>
            </div>
            <BottomNavigation active="feed" />
        </main>
    )
}
