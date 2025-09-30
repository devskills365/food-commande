import React from 'react';

const OrderModal = ({ isModalOpen, orderData, setOrderData, handleOrder, handleCloseModal }) => {
  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">Passer une commande</h2>
        <form onSubmit={handleOrder} className="space-y-4">
          
          {/* Champ Nom */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Nom</label>
            <input
              type="text"
              value={orderData.customer_name}
              onChange={(e) => setOrderData({ ...orderData, customer_name: e.target.value })}
              required
              className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
            />
          </div>
          
          {/* Champ Téléphone */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Téléphone</label>
            <input
              type="tel"
              value={orderData.customer_phone}
              onChange={(e) => setOrderData({ ...orderData, customer_phone: e.target.value })}
              required
              className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
            />
          </div>
          
          {/* Champ Adresse */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Adresse de livraison</label>
            <textarea
              value={orderData.delivery_address}
              onChange={(e) => setOrderData({ ...orderData, delivery_address: e.target.value })}
              required
              className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
              rows="3"
            />
          </div>
          
          {/* Champ Quantité */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Quantité</label>
            <input
              type="number"
              value={orderData.quantity}
              onChange={(e) => setOrderData({ ...orderData, quantity: parseInt(e.target.value) || 1 })}
              required
              min="1"
              className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Boutons */}
          <div className="flex space-x-4">
            <button
              type="submit"
              className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors duration-200"
            >
              Confirmer la commande
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors duration-200"
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderModal;