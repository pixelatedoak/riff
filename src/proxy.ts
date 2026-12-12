import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseConfig } from '@/lib/supabase/env';

export async function proxy(request: NextRequest) {
    const response = NextResponse.next({ request })
    const { url, publishableKey } = getSupabaseConfig()
    const supabase = createServerClient(
        url,
        publishableKey,
        {
            cookies: {
                getAll() { return request.cookies.getAll() },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        request.cookies.set(name, value)
                        response.cookies.set(name, value, options)
                    })
                },
            },
        }
    )
    const { data } = await supabase.auth.getClaims()
    const claims = data?.claims
    const path = request.nextUrl.pathname
    const metadata = claims?.user_metadata
    const onboardingRequired = metadata !== null
        && typeof metadata === 'object'
        && 'needs_onboarding' in metadata
        && metadata.needs_onboarding === true
    const isFileRequest = /\.[^/]+$/.test(path)
    const isAllowedDuringOnboarding = isFileRequest
        || path === '/onboarding'
        || path === '/logout'
        || path === '/auth'
        || path.startsWith('/auth/')

    if (onboardingRequired && !isAllowedDuringOnboarding) {
        const destination = request.nextUrl.clone()
        destination.pathname = '/onboarding'
        destination.search = ''
        const redirectResponse = NextResponse.redirect(destination)
        for (const cookie of response.cookies.getAll()) redirectResponse.cookies.set(cookie)
        return redirectResponse
    }

    return response
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
