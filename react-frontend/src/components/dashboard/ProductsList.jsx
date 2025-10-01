import React from 'react';

// 💡 AJOUT : La prop onEdit
const ProductsList = ({ products, setCurrentView, imageUrl, onEdit }) => {
  return (
    <section className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-gray-800">Mes Produits</h2>
        <button
          onClick={() => setCurrentView('add-product')}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors duration-200"
        >
          Ajouter un produit
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products && products.length > 0 ? (
          products.map((product) => (
            // 💡 MISE À JOUR : Passage de la prop onEdit
            <ProductCard 
              key={product.id} 
              product={product} 
              imageUrl={imageUrl} 
              onEdit={onEdit} 
            />
          ))
        ) : (
          <p className="text-gray-500 italic col-span-full">Aucun produit n'a été ajouté.</p>
        )}
      </div>
    </section>
  );
};

// Optionnel: extraire la carte produit
// 💡 MISE À JOUR : La prop onEdit est acceptée et utilisée
const ProductCard = ({ product, imageUrl, onEdit }) => (
    <div
      className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300 relative"
    >
      {product.image_url ? (
          <img
              src={imageUrl + product.image_url}
              alt={product.name}
              className="w-full h-40 object-cover rounded-t-lg mb-4"
          />
      ) : (
          <div className="w-full h-40 bg-gray-100 rounded-t-lg mb-4 flex items-center justify-center">
              <span className="text-gray-400">Aucune image</span>
          </div>
      )}
      <h3 className="text-lg font-semibold text-gray-800">{product.name}</h3>
      <p className="text-gray-600 mt-1 line-clamp-2">{product.description}</p>
      <p className="mt-3 text-lg font-bold text-blue-600">{product.price.toFixed(2)} €</p>
      
      {/* 💡 AJOUT : Bouton de modification */}
      <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
        <button
          onClick={() => onEdit(product)}
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
        >
          Modifier
        </button>
      </div>
    </div>
);


export default ProductsList;