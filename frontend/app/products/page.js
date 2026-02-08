"use client"
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/utils/api';
import Link from 'next/link';
import { FaEdit, FaTrash, FaFilePdf, FaPlus } from 'react-icons/fa';

// --- FETCH FUNCTION ---
const fetchProducts = async () => {
  // Backend response: { status: "success", products: [...] }
  const res = await api.get('/products');
  return res.data.products;
};

export default function ProductsPage() {
  const queryClient = useQueryClient();

  // 1. DATA LANA (GET)
  const { data: products, isLoading, isError } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts
  });

  // 2. DATA DELETE KARNA
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['products']); // Auto Refresh
      alert("Product Deleted Successfully!");
    },
    onError: (err) => {
      alert("Delete Failed: " + err.message);
    }
  });

  if (isLoading) return <div className="text-center mt-20 text-xl">Loading Inventory... 🦀</div>;
  if (isError) return <div className="text-center mt-20 text-red-500 text-xl">Backend is Offline or Error!</div>;

  return (
    <div className="max-w-6xl mx-auto p-4">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8 bg-white p-6 rounded-xl shadow-sm">
        <div>
            <h1 className="text-3xl font-extrabold text-slate-800">📦 Product Inventory</h1>
            <p className="text-gray-500">Manage your items, stock, and files.</p>
        </div>
        <Link 
            href="/products/add" 
            className="bg-black text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 hover:bg-gray-800 transition"
        >
            <FaPlus /> Add Item
        </Link>
      </div>

      {/* GRID LIST */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products?.map((item) => (
          <div key={item.id} className="bg-white rounded-xl shadow hover:shadow-2xl transition duration-300 border border-gray-200 overflow-hidden flex flex-col">
            
            {/* IMAGE SECTION */}
            <div className="h-48 bg-gray-100 flex items-center justify-center overflow-hidden relative">
                {item.image ? (
                    <img 
                        src={`http://127.0.0.1:8080${item.image}`} 
                        alt={item.name} 
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <span className="text-gray-400 font-bold text-sm">No Image Uploaded</span>
                )}
                
                {/* Price Tag */}
                <span className="absolute top-3 right-3 bg-black text-white text-xs font-bold px-3 py-1 rounded-full">
                    ${item.price}
                </span>
            </div>

            {/* CONTENT SECTION */}
            <div className="p-5 flex-grow">
                <div className="flex justify-between items-start mb-2">
                    <h2 className="text-xl font-bold text-gray-800 truncate" title={item.name}>{item.name}</h2>
                    <span className={`text-xs px-2 py-1 rounded font-bold ${item.stock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {item.stock > 0 ? `${item.stock} in Stock` : 'Out of Stock'}
                    </span>
                </div>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {item.description || "No description available."}
                </p>

                {/* PDF & ACTIONS */}
                <div className="flex justify-between items-center mt-auto pt-4 border-t border-gray-100">
                    
                    {item.pdf ? (
                        <a 
                            href={`http://127.0.0.1:8080${item.pdf}`} 
                            target="_blank" 
                            className="flex items-center gap-1 text-blue-600 text-sm font-bold hover:underline"
                        >
                            <FaFilePdf /> Manual
                        </a>
                    ) : (
                        <span className="text-xs text-gray-400">No PDF</span>
                    )}

                    <div className="flex gap-2">
                        <Link 
                            href={`/products/edit/${item.id}`} 
                            className="bg-blue-50 text-blue-600 p-2 rounded hover:bg-blue-100 transition"
                            title="Edit"
                        >
                            <FaEdit size={18} />
                        </Link>
                        <button 
                            onClick={() => {
                                if(confirm("Are you sure you want to delete this product?")) {
                                    deleteMutation.mutate(item.id);
                                }
                            }}
                            className="bg-red-50 text-red-600 p-2 rounded hover:bg-red-100 transition"
                            title="Delete"
                        >
                            <FaTrash size={18} />
                        </button>
                    </div>
                </div>
            </div>
          </div>
        ))}
      </div>

      {products?.length === 0 && (
        <div className="text-center py-20 bg-white rounded-xl shadow-sm mt-6">
            <h3 className="text-xl text-gray-500 font-bold">No Products Found 😢</h3>
            <p className="text-gray-400">Click "Add Item" to create your first product.</p>
        </div>
      )}

    </div>
  );
}