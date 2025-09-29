// src/pages/MenuPage.jsx

import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getSupplierMenu,createOrder } from '../services/api';


const MenuPage = () => {
  const { slug } = useParams(); // Récupère le slug de l'URL
  const [supplier, setSupplier] = useState(null);
  const [menu, setMenu] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    address: '',
  });

  const handleAddToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.product_id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { product_id: product.id, quantity: 1 }];
    });
  };

  const handleInfoChange = (e) => {
    setCustomerInfo({ ...customerInfo, [e.target.name]: e.target.value });
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const orderData = {
        supplier_id: supplier.id,
        customer_name: customerInfo.name,
        customer_phone: customerInfo.phone,
        delivery_address: customerInfo.address,
        items: cart,
      };
      await createOrder(orderData);
      alert('Commande passée avec succès !');
      setCart([]);
      setCustomerInfo({ name: '', phone: '', address: '' });
    } catch (err) {
      alert('Erreur lors de la commande. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const fetchMenuData = async () => {
      try {
        const data = await getSupplierMenu(slug);
        setSupplier(data.supplier);
        setMenu(data.menu);
      } catch (err) {
        setError('Impossible de charger le menu. Veuillez réessayer plus tard.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchMenuData();
  }, [slug]); // Le tableau de dépendances garantit que l'effet ne s'exécute que lorsque le slug change

  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-xl">Chargement du menu...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-xl text-red-500">{error}</p>
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-xl">Aucun menu trouvé pour ce restaurant.</p>
      </div>
    );
  }

  return (<div className="container mx-auto p-4 flex flex-col lg:flex-row gap-8">
      {/* Colonne de gauche : Menu et Produits */}
      <div className="lg:w-2/3">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">{supplier.name}</h1>
        <p className="text-lg text-gray-600 mb-6">Menu de la journée</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {menu.map((product) => (
            <div key={product.id} className="bg-white rounded-lg shadow-md p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-2xl font-semibold">{product.name}</h2>
                <p className="text-gray-600 my-2">{product.description}</p>
                <p className="text-xl font-bold text-blue-600">{product.price.toFixed(2)} CFA</p>
              </div>
              <button
                onClick={() => handleAddToCart(product)}
                className="mt-4 bg-blue-500 text-white font-bold py-2 px-4 rounded-full hover:bg-blue-600 transition-colors"
              >
                Ajouter au panier
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Colonne de droite : Panier et Formulaire de commande */}
      <div className="lg:w-1/3 bg-white p-6 rounded-lg shadow-md sticky top-4 h-fit">
        <h2 className="text-3xl font-bold mb-4">Votre commande</h2>
        {cart.length === 0 ? (
          <p className="text-gray-500">Votre panier est vide.</p>
        ) : (
          <div>
            {cart.map((item) => (
              <div key={item.product_id} className="flex justify-between items-center mb-2 border-b pb-2">
                <span>{item.quantity} x {menu.find(p => p.id === item.product_id).name}</span>
                <span>{(menu.find(p => p.id === item.product_id).price * item.quantity).toFixed(1)} CFA</span>
              </div>
            ))}
            <div className="flex justify-between font-bold text-xl mt-4 border-t pt-4">
              <span>Total :</span>
              <span>
                {cart.reduce((total, item) => total + menu.find(p => p.id === item.product_id).price * item.quantity, 0).toFixed(2)} CFA
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitOrder} className="mt-8">
          <h3 className="text-2xl font-semibold mb-4">Informations de livraison</h3>
          <div className="mb-4">
            <label htmlFor="name" className="block text-gray-700 font-semibold mb-2">Nom</label>
            <input
              type="text"
              id="name"
              name="name"
              value={customerInfo.name}
              onChange={handleInfoChange}
              required
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="mb-4">
            <label htmlFor="phone" className="block text-gray-700 font-semibold mb-2">Numéro de téléphone</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={customerInfo.phone}
              onChange={handleInfoChange}
              required
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="mb-4">
            <label htmlFor="address" className="block text-gray-700 font-semibold mb-2">Adresse de livraison</label>
            <textarea
              id="address"
              name="address"
              value={customerInfo.address}
              onChange={handleInfoChange}
              required
              rows="3"
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            ></textarea>
          </div>
          <button
            type="submit"
            disabled={cart.length === 0 || isLoading}
            className="w-full bg-green-600 text-white font-bold py-3 px-4 rounded-full hover:bg-green-700 transition-colors disabled:bg-gray-400"
          >
            {isLoading ? 'Envoi...' : 'Passer la commande'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default MenuPage;