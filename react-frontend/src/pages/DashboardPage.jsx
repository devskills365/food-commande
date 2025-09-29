import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupplierProducts, getSupplierOrders, createProduct } from '../services/api';

const DashboardPage = () => {
  const [products, setProducts] = useState(null);
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('orders');
  const navigate = useNavigate();
  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [productsData, ordersData] = await Promise.all([
        getSupplierProducts(),
        getSupplierOrders(),
      ]);
      setProducts(Array.isArray(productsData) ? productsData : []);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
    } catch (error) {
      console.error(error);
      if (error.message.includes('401')) {
        navigate('/login');
      }
      setProducts([]);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [navigate]);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const productToCreate = {
        ...newProduct,
        price: parseFloat(newProduct.price),
      };
      await createProduct(productToCreate);
      alert('Produit ajouté avec succès !');
      setNewProduct({ name: '', description: '', price: '' });
      await fetchData();
      setCurrentView('products');
    } catch (error) {
      alert(error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 border-4 border-blue-300 border-t-blue-600 rounded-full animate-spin"></div>
          <span className="text-lg text-gray-600">Chargement...</span>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentView) {
      case 'orders':
        return (
          <section className="space-y-6">
            <h2 className="text-2xl font-semibold text-gray-800">Commandes reçues</h2>
            {orders && orders.length > 0 ? (
              <ul className="space-y-4">
                {orders.map((order) => (
                  <li
                    key={order.id}
                    className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300"
                  >
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-semibold text-gray-800">Commande #{order.id}</span>
                      <span
                        className={`px-3 py-1 text-sm font-medium rounded-full ${
                          order.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {order.status === 'pending' ? 'En attente' : 'Confirmée'}
                      </span>
                    </div>
                    <p className="text-gray-600">Client : {order.customer_name}</p>
                    <p className="text-gray-600">Téléphone : {order.customer_phone}</p>
                    <p className="text-gray-600">Adresse : {order.delivery_address}</p>
                    <ul className="list-disc list-inside mt-3 text-gray-600">
                      {order.items.map((item, index) => (
                        <li key={index}>
                          {item.quantity} x Produit #{item.product_id}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 italic">Aucune commande reçue pour le moment.</p>
            )}
          </section>
        );

      case 'products':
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
                  <div
                    key={product.id}
                    className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300"
                  >
                    <h3 className="text-lg font-semibold text-gray-800">{product.name}</h3>
                    <p className="text-gray-600 mt-1 line-clamp-2">{product.description}</p>
                    <p className="mt-3 text-lg font-bold text-blue-600">{product.price.toFixed(2)} CFA</p>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic">Aucun produit n'a été ajouté.</p>
              )}
            </div>
          </section>
        );

      case 'add-product':
        return (
          <section className="bg-white p-8 rounded-lg shadow-sm border border-gray-100 max-w-lg mx-auto">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6">Ajouter un nouveau produit</h2>
            <form onSubmit={handleAddProduct} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nom</label>
                <input
                  type="text"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  required
                  className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  className="w-full px-4 py-2 mt-1 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-300 focus:border-blue-500 transition-colors"
                  rows="4"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Prix (CFA)</label>
                <input
                  type="number"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  required
                  step="0.01"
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
                  onClick={() => setCurrentView('products')}
                  className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors duration-200"
                >
                  Annuler
                </button>
              </div>
            </form>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Tableau de bord Fournisseur</h1>
        <div className="flex space-x-4 mb-8">
          <button
            onClick={() => setCurrentView('orders')}
            className={`px-6 py-2.5 rounded-md font-medium transition-all duration-200 ${
              currentView === 'orders'
                ? 'bg-blue-500 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            Commandes
          </button>
          <button
            onClick={() => setCurrentView('products')}
            className={`px-6 py-2.5 rounded-md font-medium transition-all duration-200 ${
              currentView === 'products'
                ? 'bg-blue-500 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            Produits
          </button>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

export default DashboardPage;