import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "@/lib/supabase/env";

export async function createClient() {
    const cookieStore = await cookies()
    const { url, publishableKey } = getSupabaseConfig()

    return createServerClient(url, publishableKey, {
        cookies: {
            getAll() {
                return cookieStore.getAll()
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
                } catch {
                    // Server Components cannot write cookies; the proxy refreshes sessions before rendering.
                }
            },
        },
    })
}

type ServerClient = Awaited<ReturnType<typeof createClient>>

export async function getCurrentUser(supabase: ServerClient) {
    const { data, error } = await supabase.auth.getClaims()
    const claims = data?.claims
    if (error || !claims || typeof claims.sub !== 'string') return null

    const metadata = claims.user_metadata
    return {
        id: claims.sub,
        email: typeof claims.email === 'string' ? claims.email : null,
        user_metadata: metadata && typeof metadata === 'object' ? metadata as Record<string, unknown> : {},
    }
}
