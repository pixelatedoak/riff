export function LoadingDots({ label = 'Loading', inline = false, size = 'default', className = '' }: {
    label?: string
    inline?: boolean
    size?: 'small' | 'default' | 'large'
    className?: string
}) {
    const dimensions = inline ? 'size-4' : size === 'large' ? 'size-12' : size === 'small' ? 'size-5' : 'size-7'

    return (
        <span
            role={inline ? undefined : 'status'}
            aria-label={inline ? undefined : label}
            aria-hidden={inline || undefined}
            className={`inline-flex shrink-0 items-center justify-center ${dimensions} ${className}`}
        >
            <span aria-hidden="true" className="relative block size-full animate-spin">
                <span className="absolute left-1/2 top-0 size-[24%] -translate-x-1/2 rounded-full bg-current" />
                <span className="absolute bottom-[10%] left-[12%] size-[24%] rounded-full bg-current" />
                <span className="absolute bottom-[10%] right-[12%] size-[24%] rounded-full bg-current" />
            </span>
        </span>
    )
}
