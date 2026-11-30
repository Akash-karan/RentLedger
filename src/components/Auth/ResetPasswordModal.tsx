import React, { useState } from 'react';
import { AlertCircle, Check, Lock } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { PASSWORD_RULES, friendlyAuthError, isStrongPassword } from '../../services/authService';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { Button } from '../Common/Button';

interface ResetPasswordModalProps {
  onDone: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({ onDone }) => {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isStrongPassword(password)) {
      setError('Password must be 8–72 characters and include a letter and a number.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) {
      setError(friendlyAuthError(updateError));
      return;
    }
    onDone();
  };

  return (
    <ModalPortal>
      <ModalOverlay onClose={onDone} className="animate-fadeIn">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-password-title"
          className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scaleUp"
        >
          <div className="border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <h2 id="reset-password-title" className="font-outfit text-xl font-extrabold text-slate-900 dark:text-white">
              Choose a New Password
            </h2>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="new-password" className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full form-control-plain text-xs font-medium ${password ? 'pl-3' : 'pl-9'}`}
                />
                {!password && (
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
              <ul className="mt-2 grid grid-cols-3 gap-1">
                {PASSWORD_RULES.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1 text-[10px] font-semibold ${
                      rule.test(password) ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-zinc-500'
                    }`}
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label htmlFor="confirm-password" className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Confirm Password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                maxLength={72}
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full form-control-plain text-xs font-medium"
              />
            </div>

            <Button type="submit" variant="primary" disabled={loading} className="w-full">
              {loading ? 'Saving...' : 'Update Password'}
            </Button>
          </form>
        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
