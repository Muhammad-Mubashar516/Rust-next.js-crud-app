import Link from 'next/link';
import { FaBoxOpen } from 'react-icons/fa';

export default function Navbar() {
  return (
    <nav className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-50">
      <div className="container mx-auto flex justify-between items-center">
        <Link href="/" className="text-2xl font-bold flex items-center gap-2 text-yellow-400">
          <FaBoxOpen /> RustStore
        </Link>
        <div className="flex gap-6 font-medium">
          <Link href="/" className="hover:text-yellow-400 transition">Home</Link>
          <Link href="/products" className="hover:text-yellow-400 transition">Products</Link>
          <Link href="/products/add" className="bg-yellow-500 text-black px-4 py-2 rounded hover:bg-yellow-400 transition font-bold">
            + Add Item
          </Link>
        </div>
      </div>
    </nav>
  );
}