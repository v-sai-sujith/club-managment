import { createAdminServiceClient } from '../../../../lib/supabase';
import { TagsClient, type UserRoleTagRow } from './TagsClient';

export const revalidate = 0;

export default async function AdminUserTagsPage() {
  const serviceClient = createAdminServiceClient();

  const { data } = await serviceClient
    .from('profiles')
    .select('id, email, role, created_at, student_profiles(name, usn, branch, tags)')
    .order('created_at', { ascending: false });

  const users: UserRoleTagRow[] = (data || []).map((row) => {
    const sp = row.student_profiles as unknown as {
      name: string;
      usn: string | null;
      branch: string | null;
      tags: string[] | null;
    } | null;

    return {
      id: row.id,
      email: row.email,
      role: row.role,
      hasStudentProfile: Boolean(sp),
      name: sp?.name || row.email.split('@')[0] || 'User',
      usn: sp?.usn || null,
      branch: sp?.branch || null,
      tags: Array.isArray(sp?.tags) ? sp.tags : [],
    };
  });

  return <TagsClient initialUsers={users} />;
}
