'use server';

import type { Database } from '@repo/supabase';
import { createServerSideClient, createServiceClient, isSupabaseConfigured } from '../../lib/supabase';
import { redirect } from 'next/navigation';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ALLOWED_OCCUPATIONS = ['president', 'vice_president', 'treasurer', 'member'] as const;

type Occupation = Database['public']['Tables']['coordinator_profiles']['Row']['occupation'];
type ServiceClient = ReturnType<typeof createServiceClient>;

function validateUploadFile(file: File | null, label: string, allowedTypes: string[]): string | null {
  if (!file || file.size === 0) {
    return `${label} is required.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `File ${file.name} exceeds the 5MB size limit.`;
  }
  if (!allowedTypes.includes(file.type)) {
    return `File type ${file.type || 'unknown'} for ${label} is not allowed.`;
  }
  return null;
}

// Helper to upload files to Supabase Storage
async function uploadFile(
  supabase: ServiceClient,
  bucket: string,
  path: string,
  file: File
): Promise<string> {
  if (file.size === 0) {
    throw new Error('Uploaded file cannot be empty.');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File ${file.name} exceeds the 5MB size limit.`);
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error(
      `File type ${file.type} is not allowed. Only JPEG, PNG, WEBP, and PDF are supported.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { data, error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });

  let finalPath = path;

  if (error) {
    if (error.message.includes('Bucket not found') || error.message.includes('not found')) {
      await supabase.storage.createBucket(bucket, { public: true });

      const retry = await supabase.storage.from(bucket).upload(path, buffer, {
        contentType: file.type,
        upsert: true,
      });

      if (retry.error) {
        throw new Error(`Failed to upload file after creating bucket: ${retry.error.message}`);
      }

      finalPath = retry.data?.path || path;
    } else {
      console.error('Storage upload error:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  } else if (data) {
    finalPath = data.path;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(finalPath);
  return publicUrl;
}

export async function loginAction(formData: FormData): Promise<void> {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;
  const role = formData.get('role') as string;
  const roleQuery = role ? `&role=${encodeURIComponent(role)}` : '';

  if (!email || !password) {
    redirect(`/login?error=Email+and+password+are+required${roleQuery}`);
  }

  if (!isSupabaseConfigured()) {
    redirect(
      `/login?error=${encodeURIComponent(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to .env and restart the server.'
      )}${roleQuery}`
    );
  }

  const supabase = await createServerSideClient();

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData.user) {
    const msg = encodeURIComponent(authError?.message || 'Invalid credentials');
    redirect(`/login?error=${msg}${roleQuery}`);
  }

  const user = authData.user;
  const serviceClient = createServiceClient();

  // Retrieve user profile using service client to bypass RLS recursion
  const { data: profile, error: profileError } = await serviceClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    redirect(`/login?error=User+profile+not+found.${roleQuery}`);
  }

  if (profile.role === 'admin') {
    await supabase.auth.signOut();
    redirect(`/login?error=Admin+users+must+log+in+to+the+admin+console.${roleQuery}`);
  }

  if (profile.role === 'coordinator') {
    const { data: coord, error: coordError } = await serviceClient
      .from('coordinator_profiles')
      .select('status')
      .eq('user_id', user.id)
      .single();

    if (coordError || !coord) {
      await supabase.auth.signOut();
      redirect(`/login?error=Coordinator+profile+not+found.${roleQuery}`);
    }

    if (coord.status === 'pending') {
      await supabase.auth.signOut();
      redirect(`/login?message=pending_approval${roleQuery}`);
    }

    if (coord.status === 'rejected') {
      await supabase.auth.signOut();
      redirect(`/login?error=Your+coordinator+application+has+been+rejected.${roleQuery}`);
    }

    redirect('/coordinator');
  }

  if (profile.role === 'student') {
    redirect('/student');
  }

  await supabase.auth.signOut();
  redirect(`/login?error=Unknown+user+role.${roleQuery}`);
}

export async function studentSignupAction(formData: FormData): Promise<void> {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;
  const name = (formData.get('name') as string)?.trim();
  const college = (formData.get('college') as string)?.trim();
  const yearStr = formData.get('year') as string;
  const phone = (formData.get('phone') as string)?.trim();

  if (!email || !password || !name || !college || !yearStr || !phone) {
    redirect('/signup/student?error=All+fields+are+required.');
  }

  if (password.length < 6) {
    redirect('/signup/student?error=Password+must+be+at+least+6+characters.');
  }

  const year = parseInt(yearStr, 10);
  if (isNaN(year) || year < 1 || year > 10) {
    redirect('/signup/student?error=Invalid+year+format.');
  }

  if (!isSupabaseConfigured()) {
    redirect(
      `/signup/student?error=${encodeURIComponent(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to .env and restart the server.'
      )}`
    );
  }

  const serviceClient = createServiceClient();

  // Check if email already exists
  const { data: existingProfile } = await serviceClient
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existingProfile) {
    redirect('/signup/student?error=An+account+with+this+email+already+exists.');
  }

  // Create auth user bypassing rate limits
  const { data: authData, error: authError } = await serviceClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError || !authData.user) {
    const msg = encodeURIComponent(authError?.message || 'Failed to register account.');
    redirect(`/signup/student?error=${msg}`);
  }

  const user = authData.user;

  // Insert profile using service client to bypass RLS issues
  const { error: profileError } = await serviceClient.from('profiles').insert({
    id: user.id,
    email,
    role: 'student',
  });

  if (profileError) {
    console.error('Profile creation error:', profileError);
    await serviceClient.auth.admin.deleteUser(user.id);
    redirect('/signup/student?error=Failed+to+create+student+profile+structure.');
  }

  // Insert student profile
  const { error: studentError } = await serviceClient.from('student_profiles').insert({
    user_id: user.id,
    name,
    college,
    year,
    phone,
  });

  if (studentError) {
    console.error('Student profile creation error:', studentError);
    await serviceClient.auth.admin.deleteUser(user.id);
    redirect('/signup/student?error=Failed+to+complete+student+profile+setup.');
  }

  // Auto-login the student after successful signup
  const supabase = await createServerSideClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    redirect('/login?message=Signup+successful.+Please+log+in.');
  }

  redirect('/student');
}

export async function coordinatorSignupAction(formData: FormData): Promise<void> {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;
  const name = (formData.get('name') as string)?.trim();
  const college = (formData.get('college') as string)?.trim();
  const phone = (formData.get('phone') as string)?.trim();
  const clubId = formData.get('clubId') as string;
  const occupationRaw = formData.get('occupation') as string;

  const photoFile = formData.get('photo') as File | null;
  const proofFile = formData.get('proof') as File | null;

  if (!email || !password || !name || !college || !phone || !clubId || !occupationRaw) {
    redirect('/signup/coordinator?error=All+fields%2C+including+file+uploads%2C+are+required.');
  }

  if (password.length < 6) {
    redirect('/signup/coordinator?error=Password+must+be+at+least+6+characters.');
  }

  if (!ALLOWED_OCCUPATIONS.includes(occupationRaw as Occupation)) {
    redirect('/signup/coordinator?error=Invalid+occupation+selected.');
  }
  const occupation = occupationRaw as Occupation;

  const photoValidationError = validateUploadFile(photoFile, 'profile photo', [
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  if (photoValidationError) {
    redirect(`/signup/coordinator?error=${encodeURIComponent(photoValidationError)}`);
  }

  const proofValidationError = validateUploadFile(proofFile, 'proof of occupation', ALLOWED_MIME_TYPES);
  if (proofValidationError) {
    redirect(`/signup/coordinator?error=${encodeURIComponent(proofValidationError)}`);
  }

  if (!isSupabaseConfigured()) {
    redirect(
      `/signup/coordinator?error=${encodeURIComponent(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to .env and restart the server.'
      )}`
    );
  }

  const serviceClient = createServiceClient();

  // Check if email already exists
  const { data: existingProfile } = await serviceClient
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existingProfile) {
    redirect('/signup/coordinator?error=An+account+with+this+email+already+exists.');
  }

  // Create Auth User bypassing rate limits
  const { data: authData, error: authError } = await serviceClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError || !authData.user) {
    const msg = encodeURIComponent(authError?.message || 'Failed to register coordinator account.');
    redirect(`/signup/coordinator?error=${msg}`);
  }

  const user = authData.user;

  try {
    const photoUrl = await uploadFile(
      serviceClient,
      'coordinator-uploads',
      `photos/${user.id}_${Date.now()}_${photoFile!.name}`,
      photoFile!
    );
    const proofUrl = await uploadFile(
      serviceClient,
      'coordinator-uploads',
      `proofs/${user.id}_${Date.now()}_${proofFile!.name}`,
      proofFile!
    );

    const { error: profileError } = await serviceClient.from('profiles').insert({
      id: user.id,
      email,
      role: 'coordinator',
    });

    if (profileError) throw profileError;

    const { error: coordError } = await serviceClient.from('coordinator_profiles').insert({
      user_id: user.id,
      name,
      college,
      phone,
      photo_url: photoUrl,
      club_id: clubId,
      occupation,
      proof_of_occupation_url: proofUrl,
      status: 'pending',
    });

    if (coordError) throw coordError;
  } catch (err: unknown) {
    console.error('Coordinator signup failed:', err);
    await serviceClient.auth.admin.deleteUser(user.id);
    const message = err instanceof Error ? err.message : 'An error occurred during coordinator signup.';
    redirect(`/signup/coordinator?error=${encodeURIComponent(message)}`);
  }

  redirect(
    '/?message=Signup+request+submitted+successfully.+You+will+be+able+to+log+in+once+an+administrator+approves+your+account.'
  );
}

export async function logoutAction(): Promise<void> {
  const supabase = await createServerSideClient();
  await supabase.auth.signOut();
  redirect('/login');
}
