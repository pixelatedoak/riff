import { redirect } from 'next/navigation'
import { BottomNavigation } from '@/app/bottom-navigation'
import { ProfileEditor, type ProfileData } from '@/app/profile/profile-editor'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import type { RiffAuthor, RiffRecord } from '@/lib/riffs/types'

export default async function ProfilePage() {
    const supabase = await createClient()
    const user = await getCurrentUser(supabase)
    if (!user) redirect('/auth/login')

    const [{ data: moderator }, { data, error }, { data: details, error: detailsError }, { data: postData }, { data: counts, error: countsError }] = await Promise.all([
        user.email
            ? supabase.from('riff_moderators').select('email').eq('email', user.email.toLowerCase()).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        supabase.from('profiles').select('id, username, full_name, avatar_url, is_private').eq('id', user.id).maybeSingle(),
        supabase.from('profile_details').select('pronouns, description, links').eq('user_id', user.id).maybeSingle(),
        supabase.from('riffs')
            .select('id, author_id, parent_riff_id, root_riff_id, kind, content, created_at, comments_enabled, allow_branches, deleted_at')
            .eq('author_id', user.id)
            .order('created_at', { ascending: false })
            .limit(100),
        supabase.rpc('get_profile_follow_counts', { p_profile_id: user.id }),
    ])

    const profile: ProfileData = {
        id: user.id,
        username: data?.username ?? String(user.user_metadata?.username ?? ''),
        full_name: data?.full_name ?? String(user.user_metadata?.full_name ?? ''),
        pronouns: details?.pronouns ?? '',
        description: details?.description ?? '',
        avatar_url: data?.avatar_url ?? String(user.user_metadata?.avatar_url ?? ''),
        links: details?.links ?? [],
        is_private: data?.is_private ?? false,
    }
    const posts = (postData ?? []) as RiffRecord[]
    const authors: RiffAuthor[] = [{
        id: user.id,
        username: profile.username || null,
        full_name: profile.full_name || null,
        avatar_url: profile.avatar_url || null,
    }]
    const { data: attachments } = posts.length > 0
        ? await supabase.from('riff_attachments').select('id, riff_id, filename, storage_path, public_url, mime_type, byte_size, media_filter, sticker, sort_order').in('riff_id', posts.map((post) => post.id)).order('sort_order', { ascending: true }).order('created_at', { ascending: true })
        : { data: [] }

    return (
        <main className="min-h-dvh bg-transparent pb-24 text-zinc-100">
            <ProfileEditor initialProfile={profile} loadError={error?.message ?? detailsError?.message ?? countsError?.message ?? null} initialPosts={posts} authors={authors} initialAttachments={attachments ?? []} isModerator={Boolean(moderator)} followerCount={counts?.[0]?.followers ?? 0} followingCount={counts?.[0]?.following ?? 0} />
            <BottomNavigation active="profile" />
        </main>
    )
}
