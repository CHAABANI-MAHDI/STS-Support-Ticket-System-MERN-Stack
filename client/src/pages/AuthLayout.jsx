import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-purple-100 to-purple-300 p-4">
      <main className="w-full max-w-md rounded-3xl bg-white/60 p-8 shadow-md backdrop-blur-md sm:p-12">
        <Link to="/" aria-label="Back to home" className="mb-8 inline-flex rounded-lg bg-purple-400/20 p-2 text-indigo-600 transition-colors hover:bg-purple-300/40">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-slate-700">{footer}</p>}
      </main>
    </div>
  );
}

/** Underlined input used across the auth screens (matches the original design). */
export const authInput =
  'w-full border-0 border-b-2 border-slate-300 bg-transparent px-0 py-2 text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-0';

export const authBtn =
  'w-full rounded-md bg-indigo-500 py-2.5 font-bold text-stone-100 transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60';

export const authErr = 'rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700';
