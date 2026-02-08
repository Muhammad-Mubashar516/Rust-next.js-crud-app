"use client"
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/utils/api';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useEffect, useState, use } from 'react';

export default function EditProduct({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { register, handleSubmit, setValue } = useForm();

  // Nayi Files ke liye State
  const [newImage, setNewImage] = useState(null);
  const [newPdf, setNewPdf] = useState(null);
  
  // Purani Image Dikhane ke liye
  const [preview, setPreview] = useState(null);

  // 1. Fetch Old Data
  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}`);
      return res.data;
    }
  });

  // Form Pre-fill karo jab data aaye
  useEffect(() => {
    if (product) {
      setValue("name", product.name);
      setValue("price", product.price);
      setValue("stock", product.stock);
      setValue("description", product.description || ""); // Agar null ho to empty string
      
      // Purani image ka preview set karo
      if (product.image) {
        setPreview(`http://127.0.0.1:8080${product.image}`);
      }
    }
  }, [product, setValue]);

  // 2. Update Request
  const updateMutation = useMutation({
    mutationFn: async (formData) => {
      // JSON nahi, FormData bhejna hai (Multipart)
      await api.put(`/products/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['products']);
      alert("Product Updated Successfully!");
      router.push('/products');
    },
    onError: (err) => {
        console.error(err);
        alert("Update Failed!");
    }
  });

  const onSubmit = (data) => {
    const formData = new FormData();
    
    // Saara Text Data Append karo (Zaroori hai)
    formData.append("name", data.name);
    formData.append("price", data.price);
    formData.append("stock", data.stock);
    formData.append("description", data.description);

    // Agar User ne nayi Image select ki hai, to hi bhejo
    if (newImage) {
        formData.append("image", newImage);
    }
    // Agar User ne naya PDF select kiya hai
    if (newPdf) {
        formData.append("pdf", newPdf);
    }

    updateMutation.mutate(formData);
  };

  if (isLoading) return <p className="text-center mt-10 font-bold">Loading...</p>;

  return (
    <div className="max-w-lg mx-auto bg-white p-8 rounded-xl shadow-lg mt-6 border-t-4 border-yellow-500">
      <h1 className="text-2xl font-bold mb-6 text-slate-800">✏️ Update Product</h1>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        
        {/* Name */}
        <div>
            <label className="block text-sm font-bold mb-1">Name</label>
            <input {...register("name")} className="w-full p-3 border rounded bg-gray-50" required />
        </div>

        {/* Price & Stock */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1">Price</label>
            <input type="number" {...register("price")} className="w-full p-3 border rounded bg-gray-50" required />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1">Stock</label>
            <input type="number" {...register("stock")} className="w-full p-3 border rounded bg-gray-50" required />
          </div>
        </div>

        {/* Description */}
        <div>
            <label className="block text-sm font-bold mb-1">Description</label>
            <textarea {...register("description")} className="w-full p-3 border rounded bg-gray-50" rows="3" />
        </div>

        {/* 👇 FILE UPDATES SECTION */}
        <div className="bg-gray-100 p-4 rounded border border-gray-300">
            <h3 className="font-bold text-sm mb-3">Update Files (Optional)</h3>
            
            {/* Image Input */}
            <div className="mb-4">
                <label className="block text-xs font-bold mb-1">Change Image:</label>
                <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => {
                        const file = e.target.files[0];
                        setNewImage(file);
                        // Preview update karo
                        if(file) setPreview(URL.createObjectURL(file));
                    }} 
                    className="text-sm"
                />
                {/* Preview Image */}
                {preview && (
                    <img src={preview} alt="Preview" className="w-20 h-20 object-cover mt-2 rounded border" />
                )}
            </div>

            {/* PDF Input */}
            <div>
                <label className="block text-xs font-bold mb-1">Change Manual (PDF):</label>
                <input 
                    type="file" 
                    accept="application/pdf" 
                    onChange={(e) => setNewPdf(e.target.files[0])} 
                    className="text-sm"
                />
                {product?.pdf && <span className="text-xs text-blue-500 block mt-1">Current: Has PDF</span>}
            </div>
        </div>

        <button type="submit" disabled={updateMutation.isPending} className="w-full bg-yellow-500 text-black p-3 rounded font-bold hover:bg-yellow-400 transition shadow">
          {updateMutation.isPending ? "Updating..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}