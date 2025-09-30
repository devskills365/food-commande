import React from 'react';
import SupplierSection from './SupplierSection'; // À créer

const SuppliersList = ({ suppliers, imageUrl, scrollRefs, scrollLeft, scrollRight, onProductClick }) => {
  if (suppliers.length === 0) {
    return (
      <div className="text-center text-gray-500 italic">
        <p>Aucun restaurant disponible pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {suppliers.map((supplier) => (
        <SupplierSection
          key={supplier.id}
          supplier={supplier}
          imageUrl={imageUrl}
          scrollRefs={scrollRefs}
          scrollLeft={scrollLeft}
          scrollRight={scrollRight}
          onProductClick={onProductClick}
        />
      ))}
    </div>
  );
};

export default SuppliersList;