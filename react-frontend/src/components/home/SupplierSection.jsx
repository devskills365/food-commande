import React from 'react';
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa';
import ProductCard from './ProductCard'; // À créer

const SupplierSection = ({ supplier, imageUrl, scrollRefs, scrollLeft, scrollRight, onProductClick }) => {
  const hasProducts = supplier.products && supplier.products.length > 0;

  return (
    <section className="space-y-6">
      {/* En-tête de la section */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">{supplier.name}</h2>
          <p className="mt-2 text-gray-600 line-clamp-2">{supplier.description}</p>
        </div>
        {hasProducts && (
          <div className="flex space-x-2">
            <button
              onClick={() => scrollLeft(supplier.id)}
              className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors duration-200"
            >
              <FaArrowLeft className="text-gray-600" />
            </button>
            <button
              onClick={() => scrollRight(supplier.id)}
              className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors duration-200"
            >
              <FaArrowRight className="text-gray-600" />
            </button>
          </div>
        )}
      </div>

      {/* Carrousel des produits */}
      {hasProducts ? (
        <div
          ref={(el) => (scrollRefs[supplier.id] = el)}
          className="flex overflow-x-auto gap-6 pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
        >
          {supplier.products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              imageUrl={imageUrl}
              supplierId={supplier.id}
              onClick={onProductClick}
            />
          ))}
        </div>
      ) : (
        <p className="text-gray-500 italic">Aucun plat disponible pour ce restaurant.</p>
      )}
    </section>
  );
};

export default SupplierSection;