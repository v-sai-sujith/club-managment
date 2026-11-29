import { createAdminServiceClient } from '../../../../lib/supabase';
import { StudentsClient, type AdminStudentItem } from './StudentsClient';

export const revalidate = 0;

export default async function AdminAllStudentsPage() {
  const serviceClient = createAdminServiceClient();

  const { data } = await serviceClient
    .from('student_profiles')
    .select('*, profiles(email, role, created_at)')
    .order('name', { ascending: true });

  const students: AdminStudentItem[] = (data || []).map((row) => {
    const prof = row.profiles as unknown as {
      email: string;
      role: string;
      created_at: string;
    } | null;
    return {
      user_id: row.user_id,
      name: row.name,
      college: row.college,
      year: row.year,
      phone: row.phone,
      usn: row.usn,
      branch: row.branch,
      semester: row.semester,
      tags: Array.isArray(row.tags) ? row.tags : [],
      email: prof?.email || '',
      role: (prof?.role as 'student' | 'coordinator' | 'admin') || 'student',
      created_at: prof?.created_at || '',
    };
  });

  return <StudentsClient initialStudents={students} />;
}
