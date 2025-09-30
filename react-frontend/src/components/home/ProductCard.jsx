import React from 'react';

const ProductCard = ({ product, imageUrl, supplierId, onClick }) => {
  const finalImageUrl = product.image_url ? imageUrl + product.image_url : null;

  return (
    <div
      key={product.id}
      className="flex-none w-72 bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300 snap-start cursor-pointer"
      onClick={() => onClick(product.id, supplierId)}
    >
      {/* Gestion de l'image */}
      {finalImageUrl ? (
        <img
          src={finalImageUrl}
          alt={product.name}
          className="w-full h-40 object-cover rounded-t-lg"
          onError={(e) => {
            // Optionnel : Gérer l'erreur d'image ici ou utiliser un composant d'image séparé
            e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 144" fill="none"><rect width="256" height="144" fill="#F3F4F6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9CA3AF">Aucune image</text></svg>';
          }}
        />
      ) : (
        <div className="w-full h-40 bg-gray-100 rounded-t-lg flex items-center justify-center">
          <span className="text-gray-400">Aucune image</span>
        </div>
      )}

      {/* Détails du produit */}
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-800">{product.name}</h3>
        <p className="text-gray-600 text-sm mt-1 line-clamp-2">{product.description}</p>
        <p className="mt-2 text-lg font-bold text-blue-600">{product.price.toFixed(2)} CFA</p>
      </div>
    </div>
  );
};

export default ProductCard;