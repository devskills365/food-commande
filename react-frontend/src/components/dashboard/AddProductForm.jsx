import React from 'react';

const AddProductForm = ({ newProduct, setNewProduct, onSubmit, onCancel }) => {
  const handleChange = (e) => {
    const { name, value, type, files } = e.target;
    setNewProduct((prevProduct) => ({
      ...prevProduct,
      [name]: type === 'file' ? files[0] : value,
    }));
  };

  return (
    <section className="bg-white p-8 rounded-lg shadow-sm border border-gray-100 max-w-lg mx-auto">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Ajouter un nouveau produit</h2>
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom</label>
          <input
            type="text"
            id="name"
            name="name"
            value={newProduct.name}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
          />
        </div>
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
          <textarea
            id="description"
            name="description"
            value={newProduct.description}
            onChange={handleChange}
            className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
            rows="4"
          />
        </div>
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-gray-700">Prix (CFA)</label>
          <input
            type="number"
            id="price"
            name="price"
            value={newProduct.price}
            onChange={handleChange}
            required
            step="0.01"
            min="0"
            className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
          />
        </div>
        <div>
          <label htmlFor="image" className="block text-sm font-medium text-gray-700">Image</label>
          <input
            type="file"
            id="image"
            name="image"
            accept="image/*"
            onChange={handleChange}
            className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
          />
        </div>
        <div className="flex space-x-4">
          <button
            type="submit"
            className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors duration-200"
          >
            Créer le produit
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors duration-200"
          >
            Annuler
          </button>
        </div>
      </form>
    </section>
  );
};

export default AddProductForm;