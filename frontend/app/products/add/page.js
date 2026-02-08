"use client"
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/utils/api';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AddProduct() {
  const { register, handleSubmit } = useForm();
  const router = useRouter();
  const queryClient = useQueryClient();
  
  // Custom State for Files
  const [image, setImage] = useState(null);
  const [pdf, setPdf] = useState(null);

  const createMutation = useMutation({
    mutationFn: async (formData) => {
      // Header change karna zaroori hai
      return api.post('/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['products']);
      alert("Product Added!");
      router.push('/products');
    },
    onError: (err) => alert("Error adding product")
  });

  const onSubmit = (data) => {
    const formData = new FormData();
    // Text Data
    formData.append("name", data.name);
    formData.append("price", data.price);
    formData.append("stock", data.stock);
    formData.append("description", data.description);
    
    // File Data (Agar select kiye hain)
    if (image) formData.append("image", image);
    if (pdf) formData.append("pdf", pdf);

    createMutation.mutate(formData);
  };

  return (
    <div className="max-w-lg mx-auto bg-white p-8 rounded-xl shadow-lg mt-6">
      <h1 className="text-2xl font-bold mb-6 text-slate-800">➕ Add Product (With Files)</h1>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Basic Fields */}
        <input {...register("name")} className="w-full p-3 border rounded" placeholder="Product Name" required />
        
        <div className="grid grid-cols-2 gap-4">
            <input type="number" {...register("price")} className="w-full p-3 border rounded" placeholder="Price" required />
            <input type="number" {...register("stock")} className="w-full p-3 border rounded" placeholder="Stock" required />
        </div>
        
        <textarea {...register("description")} className="w-full p-3 border rounded" placeholder="Description" />

        {/* 👇 FILE INPUTS */}
        <div className="space-y-2 border p-3 rounded bg-gray-50">
            <div>
                <label className="block text-xs font-bold mb-1">Product Image</label>
                <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
            </div>
            <div>
                <label className="block text-xs font-bold mb-1">Manual (PDF)</label>
                <input type="file" accept="application/pdf" onChange={(e) => setPdf(e.target.files[0])} />
            </div>
        </div>

        <button type="submit" disabled={createMutation.isPending} className="w-full bg-slate-900 text-white p-3 rounded font-bold hover:bg-slate-800">
          {createMutation.isPending ? "Uploading..." : "Save Product"}
        </button>
      </form>
    </div>
  );
}