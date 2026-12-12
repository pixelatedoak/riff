import { redirect } from 'next/navigation'
import { OnboardingWizard } from '@/app/onboarding/onboarding-wizard'
import { createClient, getCurrentUser } from '@/lib/supabase/server'

export default async function OnboardingPage() {
    const supabase = await createClient()
    const user = await getCurrentUser(supabase)
    if (!user) redirect('/auth/login')
    if (user.user_metadata?.needs_onboarding !== true) redirect('/')

    const { data: profile, error } = await supabase
        .from('profiles')
        .select('username, full_name')
        .eq('id', user.id)
        .maybeSingle()

    return (
        <main className="min-h-dvh bg-riff-bg px-4 py-10 text-riff-text sm:px-6 sm:py-14">
            <OnboardingWizard
                initialDisplayName={profile?.full_name ?? ''}
                username={profile?.username ?? String(user.user_metadata?.username ?? '')}
                initialError={error ? 'Could not load your profile details. You can still enter your display name and continue.' : ''}
            />
        </main>
    )
}
