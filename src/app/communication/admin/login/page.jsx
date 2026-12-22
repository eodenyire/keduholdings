import { connection } from 'next/server';
import StaffLoginForm from './login-form';

export default async function StaffLoginPage() {
  await connection();

  return <StaffLoginForm
    supabaseUrl={process.env.SUPABASE_URL?.trim() || ''}
    publishableKey={process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || ''}
    authConfigured={Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_PUBLISHABLE_KEY?.trim() && process.env.SUPABASE_SECRET_KEY?.trim())}
  />;
}
