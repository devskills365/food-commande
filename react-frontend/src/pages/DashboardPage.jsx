import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupplierProducts, getSupplierOrders, createProduct } from '../services/api';

const DashboardPage = () => {
  const [products, setProducts] = useState(null); // Initialize with null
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
        getSupplierOrders()
      ]);

      // Check if data is an array before setting the state
      setProducts(Array.isArray(productsData) ? productsData : []);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
    } catch (error) {
      console.error(error);
      if (error.message.includes('401')) {
        navigate('/login');
      }
      setProducts([]); // Set to an empty array on error to prevent null issues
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
        price: parseFloat(newProduct.price)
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
    return <div className="text-center mt-20">Chargement du tableau de bord...</div>;
  }
  
  const renderContent = () => {
    switch (currentView) {
      case 'orders':
        return (
          <section>
            <h2 className="text-2xl font-semibold mb-4">Commandes reçues</h2>
            {/* The null check is performed by initializing the state to [] or checking if it's not null */}
            {orders && orders.length > 0 ? (
              <ul className="space-y-4">
                {orders.map((order) => (
                  <li key={order.id} className="bg-white p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-bold">Commande #{order.id}</span>
                      <span className={`px-2 py-1 text-sm rounded-full ${order.status === 'pending' ? 'bg-yellow-200 text-yellow-800' : 'bg-green-200 text-green-800'}`}>
                        {order.status}
                      </span>
                    </div>
                    <p>Client : {order.customer_name} ({order.customer_phone})</p>
                    <p>Adresse : {order.delivery_address}</p>
                    <ul className="list-disc list-inside mt-2">
                      {order.items.map((item, index) => (
                        <li key={index}>
                          {item.quantity} x {item.product_id}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Aucune commande reçue pour le moment.</p>
            )}
          </section>
        );

      case 'products':
        return (
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold">Mes Produits</h2>
              <button onClick={() => setCurrentView('add-product')} className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600">
                Ajouter un produit
              </button>
            </div>
            {/* CORRECTION: We've ensured `products` is an array, so no check is strictly needed, but it's good practice */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products && products.length > 0 ? (
                products.map((product) => (
                  <div key={product.id} className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="text-xl font-bold">{product.name}</h3>
                    <p className="text-gray-600 mt-1">{product.description}</p>
                    <p className="mt-2 text-lg font-bold">{product.price.toFixed(2)} €</p>
                  </div>
                ))
              ) : (
                <p>Aucun produit n'a été ajouté.</p>
              )}
            </div>
          </section>
        );

      case 'add-product':
        return (
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold mb-4">Ajouter un nouveau produit</h2>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nom</label>
                <input
                  type="text"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  required
                  className="w-full px-4 py-2 mt-1 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  className="w-full px-4 py-2 mt-1 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Prix</label>
                <input
                  type="number"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: parseFloat(e.target.value) || '' })}
                  required
                  step="0.01"
                  className="w-full px-4 py-2 mt-1 border rounded-md"
                />
              </div>
              <div className="flex space-x-4">
                <button
                  type="submit"
                  className="bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors"
                >
                  Créer le produit
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('products')}
                  className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-4xl font-bold mb-8">Tableau de bord Fournisseur</h1>
      
      <div className="flex space-x-4 mb-8">
        <button
          onClick={() => setCurrentView('orders')}
          className={`px-6 py-3 rounded-lg shadow-md font-semibold transition-colors ${currentView === 'orders' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
        >
          Voir les commandes
        </button>
        <button
          onClick={() => setCurrentView('products')}
          className={`px-6 py-3 rounded-lg shadow-md font-semibold transition-colors ${currentView === 'products' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
        >
          Gérer les menus
        </button>
      </div>

      {renderContent()}

    </div>
  );
};

export default DashboardPage;