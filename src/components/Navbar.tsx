import Link from 'next/link';
import SearchHotkeyLink from './SearchHotkeyLink';

export default function Navbar() {
  return (
    <nav className="w-full border-b border-gray-200 dark:border-gray-800 mb-8">
      <div className="max-w-4xl mx-auto p-4 flex justify-between items-center">
        <Link href="/" className="font-bold text-xl tracking-tight">
          QuantumEinstein
        </Link>
        <div className="flex gap-6 text-sm font-medium text-gray-600 dark:text-gray-300">
          <SearchHotkeyLink />
          <Link href="/notes" className="hover:text-black dark:hover:text-white transition-colors">Notes</Link>
          <Link href="/lab" className="hover:text-black dark:hover:text-white transition-colors">Lab</Link>
          <Link href="/research" className="hover:text-black dark:hover:text-white transition-colors">Research</Link>
          <Link href="/ideas" className="hover:text-black dark:hover:text-white transition-colors">Ideas</Link>
          <Link href="/blog" className="hover:text-black dark:hover:text-white transition-colors">Blog</Link>
        </div>
      </div>
    </nav>
  );
}