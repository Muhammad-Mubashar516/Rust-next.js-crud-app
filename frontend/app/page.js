import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] text-center">
      <h1 className="text-6xl font-extrabold text-slate-800 mb-6">
        ⚡ Blazing Fast <span className="text-yellow-600">CRUD</span>
      </h1>
      <p className="text-xl text-gray-600 mb-8 max-w-2xl">
        Manage your inventory with the power of <b>Rust (Backend)</b> and <b>Next.js (Frontend)</b>.
        Experience zero lag and high performance.
      </p>
      <Link href="/products" className="bg-slate-900 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-slate-800 transition shadow-2xl">
        View Inventory
      </Link>
    </div>
  );
}