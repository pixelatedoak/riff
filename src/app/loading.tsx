import { LoadingDots } from '@/components/loading-dots'

export default function Loading() {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-riff-bg text-riff-text">
            <LoadingDots label="Loading Riff" size="large" className="text-riff-accent" />
        </main>
    )
}
