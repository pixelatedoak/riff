import Link from 'next/link'
import Image from 'next/image'
import { Icon } from '@/components/icon'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const sampleBranches = [
    { label: 'A library', text: 'The door leads to a library where every book is tomorrow’s newspaper.' },
    { label: 'A different world', text: 'It opens into the same kitchen, but in a city beneath the sea.' },
]

export function LandingPage() {
    return (
        <main className="riff-landing-backdrop relative isolate min-h-dvh overflow-hidden text-riff-text">
            <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 sm:py-7">
                <Link href="/" aria-label="Riff home" className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight">
                    <Image src="/icons/riff-icon-remake-192.png" width={36} height={36} alt="" className="size-9 rounded-xl" />
                    Riff
                </Link>
                <nav aria-label="Account" className="flex items-center gap-2 sm:gap-3">
                    <Link href="/explore" className="rounded-xl px-3 py-2.5 text-sm font-medium text-riff-muted transition hover:bg-riff-surface-2 hover:text-riff-text">Explore</Link>
                    <Link href="/auth/login" className="rounded-xl px-3 py-2.5 text-sm font-medium text-riff-muted transition hover:bg-riff-surface-2 hover:text-riff-text">Sign in</Link>
                    <Link href="/auth/signup" className={cn(buttonVariants({ size: 'compact' }), 'min-h-10 rounded-xl px-4 text-sm')}>Join Riff<Icon name="arrow-up-right" size={15} /></Link>
                </nav>
            </header>

            <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-16">
                <div className="max-w-2xl">
                    <h1 className="max-w-xl text-5xl font-semibold leading-[1.02] tracking-[-0.055em] text-riff-text sm:text-6xl lg:text-7xl">
                        Start a thought.
                        <span className="mt-1 block bg-gradient-to-r from-riff-accent-soft via-amber-200 to-emerald-200 bg-clip-text text-transparent">See where it goes.</span>
                    </h1>
                    <p className="mt-6 max-w-lg text-base leading-7 text-riff-muted sm:text-lg sm:leading-8">
                        Riffs grow through branches, not just replies.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link href="/auth/signup" className={cn(buttonVariants(), 'min-h-12 rounded-xl px-5 text-sm')}>Start your first Riff<Icon name="arrow-up-right" size={16} /></Link>
                        <Link href="/auth/login" className="rounded-xl border border-riff-outline bg-riff-surface/70 px-5 py-3 text-sm font-medium text-riff-text transition hover:bg-riff-surface-2">I already have an account</Link>
                    </div>
                </div>

                <section aria-labelledby="sample-title" className="relative mx-auto w-full max-w-xl">
                    <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-riff-accent/[0.1] via-transparent to-emerald-300/[0.08] blur-xl" />
                    <div className="riff-glass-panel relative rounded-[1.6rem] p-4 sm:p-6">
                        <div className="mb-4 flex items-center justify-between gap-3 px-1">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-riff-faint">A sample conversation</p>
                                <h2 id="sample-title" className="mt-1 text-sm font-medium text-riff-muted">One thought, more than one direction</h2>
                            </div>
                            <span className="rounded-full border border-riff-outline bg-riff-surface-2 px-2.5 py-1 text-[10px] font-medium text-riff-faint">EXAMPLE</span>
                        </div>

                        <article className="rounded-2xl border border-riff-accent/25 bg-gradient-to-br from-riff-accent/[0.1] to-riff-surface-low p-4 sm:p-5">
                            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-riff-accent-soft"><Icon name="branch" size={13} /> Starting thought</p>
                            <p className="mt-3 text-lg font-medium leading-7 tracking-tight text-riff-text sm:text-xl">A tiny door appears in your kitchen wall. Where does it lead?</p>
                        </article>

                        <div className="ml-5 mt-3 space-y-3 border-l border-riff-outline pl-4 sm:ml-7 sm:pl-5">
                            {sampleBranches.map((branch, index) => (
                                <article key={branch.label} className={`riff-glass-branch relative rounded-xl border p-4 ${index === 0 ? 'border-emerald-200/15' : 'border-sky-200/15'}`}>
                                    <span aria-hidden="true" className={`absolute -left-[1.32rem] top-6 h-px w-5 sm:-left-[1.57rem] sm:w-6 ${index === 0 ? 'bg-emerald-200/30' : 'bg-sky-200/30'}`} />
                                    <p className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${index === 0 ? 'text-emerald-200/80' : 'text-sky-200/80'}`}>A branch · {branch.label}</p>
                                    <p className="mt-2 text-sm leading-6 text-riff-text">{branch.text}</p>
                                </article>
                            ))}
                        </div>

                        <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-riff-outline px-4 py-3 text-xs text-riff-faint">
                            <Icon name="plus" size={14} className="text-riff-accent" /> Your next thought could become another branch
                        </div>
                    </div>
                </section>
            </section>

            <section aria-labelledby="riff-types-title" className="border-y border-riff-outline bg-riff-surface-low/70">
                <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-riff-accent-soft">Two ways to share</p>
                    <h2 id="riff-types-title" className="mt-2 text-2xl font-semibold tracking-tight text-riff-text">Start a thread, or stand alone.</h2>
                    <div className="mt-6 grid gap-4 md:grid-cols-2">
                        <article className="rounded-2xl border border-riff-accent/25 bg-riff-accent/[0.05] p-5">
                            <p className="flex items-center gap-2 text-sm font-semibold text-riff-text"><Icon name="branch" size={17} className="text-riff-accent-soft" />Riff <span className="rounded-full border border-riff-accent/20 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-riff-accent-soft">Branching thread</span></p>
                            <p className="mt-3 text-sm leading-6 text-riff-muted">Ask a question or set a scene. Each reply opens a new path.</p>
                        </article>
                        <article className="rounded-2xl border border-riff-outline bg-riff-surface p-5">
                            <p className="flex items-center gap-2 text-sm font-semibold text-riff-text"><Icon name="file" size={17} className="text-riff-muted" />Black Riff <span className="rounded-full border border-riff-outline px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-riff-faint">Standalone</span></p>
                            <p className="mt-3 text-sm leading-6 text-riff-muted">Share a finished thought, photo, or update. Standalone—not private.</p>
                        </article>
                    </div>
                </div>
            </section>

            <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-riff-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <p>Riff · One spark. Many directions.</p>
                <Link href="/auth/signup" className="inline-flex w-fit items-center gap-1.5 font-medium text-riff-accent-soft transition hover:text-riff-text">Make room for the next idea<Icon name="arrow-up-right" size={13} /></Link>
            </footer>
        </main>
    )
}
