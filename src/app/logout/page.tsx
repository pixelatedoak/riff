import Link from 'next/link'
import { SignOutButton } from '@/app/signout-button'

export default function LogoutPage() {
    return <main className="grid min-h-dvh place-items-center bg-riff-bg px-4 py-10 text-riff-text">
        <section className="w-full max-w-md rounded-card border border-riff-outline bg-riff-surface p-6 text-center sm:p-8">
            <p className="riff-overline">Account</p>
            <h1 className="riff-page-heading mt-2 text-3xl">Sign out of Riff?</h1>
            <p className="mt-3 text-sm leading-6 text-riff-muted">You can sign back in whenever you’re ready.</p>
            <div className="mt-6 flex flex-col items-center gap-3">
                <SignOutButton />
                <Link href="/onboarding" className="text-sm text-riff-muted underline underline-offset-4 hover:text-riff-text">Return to setup</Link>
            </div>
        </section>
    </main>
}
