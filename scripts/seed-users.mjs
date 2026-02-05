import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Load .env.local then .env into process.env (only missing keys)
function loadEnvFiles() {
const files = ['.env.local', '.env'];
for (const f of files) {
    const p = join(process.cwd(), f);
    if (!existsSync(p)) continue;
    const lines = readFileSync(p, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim().replace(/^export\s+/, '');
      let v = trimmed.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (process.env[k] === undefined) process.env[k] = v;
    }
}
}
loadEnvFiles();

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
console.error('Missing SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.');
process.exit(1);
}
const supabase = createClient(url, serviceKey);

async function findUserIdByEmail(email) {
// Prefer users table (cheap)
const { data: prof } = await supabase.from('users').select('id').eq('email', email).maybeSingle();
if (prof?.id) return prof.id;
// Fallback: listUsers and search for email (works across versions)
if (supabase.auth?.admin?.listUsers) {
    let page = 1;
    const perPage = 1000;
    for (;;) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
      if (error) break;
      const hit = data.users?.find(u => (u.email || '').toLowerCase() === email.toLowerCase());
      if (hit) return hit.id;
      if (!data?.users?.length || data.users.length < perPage) break;
      page += 1;
    }
}
return null;
}

async function ensureUser(email, password, role) {
let userId = await findUserIdByEmail(email);
if (!userId) {
    // Try to create
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error && !String(error.message || '').toLowerCase().includes('already')) throw error;
    userId = data?.user?.id || (await findUserIdByEmail(email));
    if (!userId) throw new Error(`Could not create or find user: ${email}`);
    console.log(data?.user ? 'Created user:' : 'Found existing user:', email);
} else {
    console.log('User exists:', email);
}
// Ensure user record + role
const { error: upErr } = await supabase
    .from('users')
    .upsert({ id: userId, email, role }, { onConflict: 'id' });
if (upErr) throw upErr;
return { id: userId };
}

async function enrollUser(userId, courseSlug) {
const { data: course } = await supabase.from('courses').select('id').eq('slug', courseSlug).maybeSingle();
if (!course) {
    console.warn('Course not found for slug:', courseSlug);
    return;
}
const { error } = await supabase
    .from('enrollments')
    .upsert({ user_id: userId, course_id: course.id, status: 'active' }, { onConflict: 'user_id,course_id' });
if (error) throw error;
console.log('Enrolled user into', courseSlug);
}

(async () => {
try {
    await ensureUser('admin@example.com', 'password', 'admin');
    const user = await ensureUser('user@example.com', 'password', 'user');
    await enrollUser(user.id, 'next-basics');
    console.log('Seeding users completed.');
} catch (e) {
    console.error('Seeding failed:', e);
    process.exit(1);
}
})();
