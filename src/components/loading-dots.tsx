import Image from 'next/image'

export function LoadingDots({ label = 'Loading', inline = false, size = 'default', className = '' }: {
    label?: string
    inline?: boolean
    size?: 'small' | 'default' | 'large'
    className?: string
}) {
    const dimensions = inline ? 'h-4 w-6' : size === 'large' ? 'h-24 w-40' : size === 'small' ? 'h-6 w-10' : 'h-10 w-16'

    return (
        <span
            role={inline ? undefined : 'status'}
            aria-label={inline ? undefined : label}
            aria-hidden={inline || undefined}
            className={`inline-flex shrink-0 items-center justify-center ${dimensions} ${className}`}
        >
            <Image src="/assets/riff-loader.svg" width={80} height={48} alt="" className="h-full w-full object-contain" unoptimized />
        </span>
    )
}
