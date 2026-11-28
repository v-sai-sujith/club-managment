import type { ProfileRow, StudentProfileRow } from '@repo/supabase';
import { createAdminServiceClient } from '../../../../lib/supabase';
import { deleteUserAction } from '../../../actions/admin';
import Link from 'next/link';

export const revalidate = 0;

interface PageProps {
  searchParams: Promise<{ activeTab?: string; tag?: string }>;
}

type StudentWithEmail = StudentProfileRow & {
  profiles: Pick<ProfileRow, 'email'> | null;
};

type RegistrationTagRow = {
  student_user_id: string;
  events: { clubs: { name: string } | null } | null;
};

export default async function TaggedStudentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeTab = params.activeTab || 'year';
  const selectedTag = params.tag || '';
  const supabase = createAdminServiceClient();

  const { data: students } = await supabase
    .from('student_profiles')
    .select('*, profiles(email)');

  const { data: registrations } = await supabase
    .from('registrations')
    .select('student_user_id, events(clubs(name))');

  const allStudents = (students || []) as unknown as StudentWithEmail[];
  const allRegs = (registrations || []) as unknown as RegistrationTagRow[];

  const studentClubMap: Record<string, Set<string>> = {};
  allRegs.forEach((reg) => {
    const userId = reg.student_user_id;
    const clubName = reg.events?.clubs?.name;
    if (userId && clubName) {
      if (!studentClubMap[userId]) {
        studentClubMap[userId] = new Set();
      }
      studentClubMap[userId].add(clubName);
    }
  });

  const yearTags: Record<string, StudentWithEmail[]> = {};
  const collegeTags: Record<string, StudentWithEmail[]> = {};
  const clubTags: Record<string, StudentWithEmail[]> = {};

  allStudents.forEach((student) => {
    const yKey = `Year ${student.year}`;
    if (!yearTags[yKey]) yearTags[yKey] = [];
    yearTags[yKey].push(student);

    const cKey = student.college;
    if (cKey) {
      if (!collegeTags[cKey]) collegeTags[cKey] = [];
      collegeTags[cKey].push(student);
    }

    const userClubs = studentClubMap[student.user_id];
    if (userClubs) {
      userClubs.forEach((clubName) => {
        if (!clubTags[clubName]) clubTags[clubName] = [];
        clubTags[clubName].push(student);
      });
    }
  });

  let currentTags: Record<string, StudentWithEmail[]> = {};
  if (activeTab === 'year') {
    currentTags = yearTags;
  } else if (activeTab === 'college') {
    currentTags = collegeTags;
  } else if (activeTab === 'club') {
    currentTags = clubTags;
  }

  const tagList = Object.keys(currentTags).sort();
  const activeTag = selectedTag || tagList[0] || '';
  const activeStudents = activeTag ? currentTags[activeTag] || [] : [];

  const handleDelete = async (userId: string) => {
    'use server';
    await deleteUserAction(userId);
  };

  return (
    <div className="space-y-8 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold uppercase tracking-wider">
            <Link href="/users" className="hover:text-blue-600 transition">
              User Management
            </Link>
            <span>/</span>
            <span className="text-slate-700">Tags Explorer</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Segmented Tags{' '}
            <span className="text-blue-600 underline decoration-blue-200 decoration-wavy underline-offset-8">
              Explorer
            </span>
          </h1>
          <p className="text-slate-500 text-sm">
            View and manage students grouped by academic, division, and event registration tags.
          </p>
        </div>
        <Link
          href="/users"
          className="self-start sm:self-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 rounded-xl border border-slate-200 text-xs font-bold transition flex items-center gap-2"
        >
          ← Back to Users
        </Link>
      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-200 gap-2">
        <Link
          href="/users/tags?activeTab=year"
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            activeTab === 'year'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-blue-600 hover:border-slate-300'
          }`}
        >
          📅 Academic Years
        </Link>
        <Link
          href="/users/tags?activeTab=college"
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            activeTab === 'college'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-blue-600 hover:border-slate-300'
          }`}
        >
          🏫 Academic Colleges
        </Link>
        <Link
          href="/users/tags?activeTab=club"
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            activeTab === 'club'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-blue-600 hover:border-slate-300'
          }`}
        >
          🏆 Active Club Registrations
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Tags Side Navigation */}
        <div className="lg:col-span-1 space-y-3">
          <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider pl-1">
            Select Tag
          </span>
          <div className="glass-panel p-2 rounded-2xl flex flex-col gap-1">
            {tagList.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No tags available in this category.</p>
            ) : (
              tagList.map((tag) => {
                const count = currentTags[tag]?.length || 0;
                const isSelected = tag === activeTag;
                return (
                  <Link
                    key={tag}
                    href={`/users/tags?activeTab=${activeTab}&tag=${encodeURIComponent(tag)}`}
                    className={`flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-blue-50 text-blue-600 border border-blue-200'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600 border border-transparent'
                    }`}
                  >
                    <span className="truncate max-w-[130px]">{tag}</span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[9px] font-bold ${
                        isSelected
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {count}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Tagged Students Table/List */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span>🏷️</span> Tagged: <span className="text-blue-600 font-black">{activeTag || 'None'}</span>
            </h2>
            <span className="text-xs text-slate-500 font-semibold">
              {activeStudents.length} student{activeStudents.length !== 1 && 's'} listed
            </span>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden">
            {!activeTag ? (
              <p className="text-xs text-slate-500 text-center py-16">
                Please select a tag from the left sidebar.
              </p>
            ) : activeStudents.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-16">
                No students belong to this tag category.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeStudents.map((student) => (
                  <div
                    key={student.user_id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-slate-800 text-sm">{student.name}</h3>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-200 text-[9px] font-bold">
                          Year {student.year}
                        </span>
                      </div>
                      <p className="text-slate-600">📧 {student.profiles?.email}</p>
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[9px] text-slate-600 font-semibold">
                          🏫 {student.college}
                        </span>
                        {studentClubMap[student.user_id] &&
                          Array.from(studentClubMap[student.user_id]!).map((clubName) => (
                            <span
                              key={clubName}
                              className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[9px] text-blue-600 font-bold"
                            >
                              🏆 {clubName}
                            </span>
                          ))}
                      </div>
                    </div>
                    <form action={handleDelete.bind(null, student.user_id)}>
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-semibold transition"
                      >
                        Delete
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
