import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bell, Ticket, Zap, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: Ticket, color: 'text-blue-600 bg-blue-100', title: 'Easy Ticket Creation', text: 'Submit tickets in seconds with a clear form. Add priorities, categories and file attachments so nothing gets lost.' },
  { icon: Bell, color: 'text-cyan-600 bg-cyan-100', title: 'Real-time Updates', text: 'Instant in-app notifications over WebSockets when a ticket is assigned, answered or resolved — no refreshing.' },
  { icon: BarChart3, color: 'text-green-600 bg-green-100', title: 'Admin Dashboard', text: 'Overview stats, assignment, status management and user administration in one place.' },
  { icon: ShieldCheck, color: 'text-yellow-600 bg-yellow-100', title: 'Secure by Default', text: 'Hashed passwords, httpOnly sessions and role-based access keep customer data private.' },
];

export default function Landing() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center bg-gradient-to-b from-purple-100 to-purple-300 text-slate-900">
      <nav className={`fixed top-0 z-50 flex w-full items-center justify-between px-4 py-4 shadow-md transition-all duration-300 sm:px-6 ${scrolled ? 'bg-white/60 backdrop-blur-md' : 'bg-white'}`}>
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-purple-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-blue-600"><Zap className="h-4 w-4 text-white" /></span>
          <span className="hidden sm:inline">STS Support Ticket System</span><span className="sm:hidden">STS</span>
        </Link>
        <div className="flex items-center gap-3">
          {user ? (
            <Link to="/dashboard" className="rounded bg-purple-600 px-4 py-2 text-sm text-white hover:bg-purple-700">Open Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="rounded bg-purple-600 px-4 py-2 text-sm text-white hover:bg-purple-700">Login</Link>
              <Link to="/register" className="rounded border border-purple-700 px-4 py-2 text-sm text-purple-700 hover:bg-purple-100">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      <main className="mt-32 flex w-full flex-1 flex-col items-center px-4 text-center sm:mt-40">
        <h1 className="mb-6 bg-gradient-to-r from-blue-600 via-purple-500 to-indigo-400 bg-clip-text text-4xl font-bold text-transparent sm:text-5xl">Streamline Your Support Process</h1>
        <p className="mb-8 max-w-xl text-purple-800">
          Manage support tickets efficiently with one comprehensive system. Create, track and resolve issues seamlessly with real-time updates and powerful admin tools.
        </p>
        <Link to={user ? '/dashboard' : '/register'} className="inline-flex items-center gap-2 rounded bg-purple-600 px-5 py-2.5 text-lg text-white hover:bg-purple-700">
          {user ? 'Go to Dashboard' : 'Get Started'} <ArrowRight className="h-5 w-5" />
        </Link>

        <section id="features" className="w-full max-w-6xl scroll-mt-24 py-16">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, color, title, text }) => (
              <div key={title} className="rounded-2xl border bg-gray-50 p-6 text-left shadow-sm transition hover:shadow-md">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-lg ${color}`}><Icon className="h-5 w-5" /></div>
                <h3 className="mb-2 text-lg font-semibold text-gray-900">{title}</h3>
                <p className="text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-16 w-full max-w-5xl rounded-[2vw] bg-purple-400 px-6 py-10">
          <h2 className="mb-4 text-xl font-bold text-purple-50 md:text-3xl">Ready to Streamline Support?</h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-purple-50">Create your account, open your first ticket and let your team resolve issues faster.</p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to={user ? '/dashboard' : '/register'} className="rounded-lg bg-white px-8 py-4 text-lg font-semibold text-purple-600 shadow-lg transition hover:bg-gray-100">{user ? 'Open Dashboard' : 'Create Free Account'}</Link>
            <a href="#features" className="rounded-lg border-2 border-white px-8 py-4 text-lg font-semibold text-white transition hover:bg-white/10">Learn More</a>
          </div>
        </section>
      </main>

      <footer className="w-full bg-white p-6 text-center text-purple-800 shadow-inner">&copy; {new Date().getFullYear()} STS Support Ticket System</footer>
    </div>
  );
}
