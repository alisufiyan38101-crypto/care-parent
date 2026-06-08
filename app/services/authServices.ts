import { supabase } from '@/app/lib/supabase';

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
   { redirectTo: 'https://doula-link.netlify.app/reset-password' }
  );
  // Intentionally swallow error — prevents email enumeration
  if (error) console.warn('[authService] reset:', error.message);
}

export async function updatePassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8)       return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password))   return 'Must include at least one uppercase letter.';
  if (!/[0-9]/.test(password))   return 'Must include at least one number.';
  return null;
}