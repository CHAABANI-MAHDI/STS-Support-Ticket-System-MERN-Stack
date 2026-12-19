import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gradient-to-b from-purple-100 to-purple-300 p-6 text-center">
      <p className="bg-gradient-to-r from-blue-600 to-purple-500 bg-clip-text text-7xl font-bold text-transparent">404</p>
      <h1 className="text-2xl font-semibold text-slate-900">Page not found</h1>
      <p className="text-slate-600">The page you're looking for doesn't exist or was moved.</p>
      <Link to="/" className="rounded-lg bg-purple-600 px-5 py-2.5 font-medium text-white hover:bg-purple-700">Back to home</Link>
    </div>
  );
}
