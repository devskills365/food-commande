import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllSuppliersWithProducts, createOrder } from '../services/api';

const HomePage = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [orderData, setOrderData] = useState({
    quantity: 1,
    customer_name: '',
    customer_phone: '',
    delivery_address: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const data = await getAllSuppliersWithProducts();
        setSuppliers(data);
      } catch (err) {
        setError('Erreur lors du chargement des restaurants.');
        console.error('Failed to fetch suppliers:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSuppliers();
  }, []);

  const handleOpenOrderModal = (productId, supplierId) => {
    setSelectedProduct({ productId, supplierId });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setOrderData({ quantity: 1, customer_name: '', customer_phone: '', delivery_address: '' });
    setSelectedProduct(null);
  };

  const handleOrder = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const order = {
        items: [{ product_id: selectedProduct.productId, quantity: orderData.quantity }],
        supplier_id: selectedProduct.supplierId,
        customer_name: orderData.customer_name,
        customer_phone: orderData.customer_phone,
        delivery_address: orderData.delivery_address,
      };
      await createOrder(order);
      alert('Commande passée avec succès !');
      handleCloseModal();
    } catch (err) {
      alert('Échec de la commande : ' + (err.message || 'Erreur inconnue'));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 border-4 border-blue-300 border-t-blue-600 rounded-full animate-spin"></div>
          <span className="text-lg text-gray-600">Chargement des restaurants...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-lg text-red-600 font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800">Trouvez et commandez votre repas !</h1>
          <p className="mt-4 text-lg text-gray-600">Découvrez les menus de nos restaurants partenaires.</p>
        </div>

        <div className="space-y-12">
          {suppliers.length > 0 ? (
            suppliers.map((supplier) => (
              <section key={supplier.id} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-semibold text-gray-800">{supplier.name}</h2>
                  <p className="mt-2 text-gray-600 line-clamp-2">{supplier.description}</p>
                </div>
                {supplier.products && supplier.products.length > 0 ? (
                  <div className="flex overflow-x-auto gap-6 pb-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                    {supplier.products.map((product) => (
                      <div
                        key={product.id}
                        className="flex-none w-72 bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300 snap-start cursor-pointer"
                        onClick={() => handleOpenOrderModal(product.id, supplier.id)}
                      >
                        <img
                          src={product.image_url || 'https://via.placeholder.com/256x144.png?text=Image'}
                          alt={product.name}
                          className="w-full h-40 object-cover rounded-t-lg"
                        />
                        <div className="p-4">
                          <h3 className="text-lg font-semibold text-gray-800">{product.name}</h3>
                          <p className="text-gray-600 text-sm mt-1 line-clamp-2">{product.description}</p>
                          <p className="mt-2 text-lg font-bold text-blue-600">{product.price.toFixed(2)} CFA</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">Aucun plat disponible pour ce restaurant.</p>
                )}
              </section>
            ))
          ) : (
            <div className="text-center text-gray-500 italic">
              <p>Aucun restaurant disponible pour le moment.</p>
            </div>
          )}
        </div>

        {/* Modal for Order */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Passer une commande</h2>
              <form onSubmit={handleOrder} className="space-y-4">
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
        )}
      </div>
    </div>
  );
};

export default HomePage;