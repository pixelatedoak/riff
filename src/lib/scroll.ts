export function scrollExpandedContentIntoView(element: HTMLElement) {
    const bottom = element.getBoundingClientRect().bottom
    const visibleBottom = window.innerHeight - 24
    if (bottom <= visibleBottom) return

    window.scrollBy({
        top: bottom - visibleBottom,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
}
