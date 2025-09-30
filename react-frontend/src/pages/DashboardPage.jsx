// src/pages/DashboardPage.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
// 💡 MISE À JOUR : Assurez-vous d'importer updateOrderStatus (vous devez le créer dans ../services)
import { getSupplierProducts, getSupplierOrders, createProduct, updateOrderStatus } from '../services'; 

import LoadingSpinner from '../components/common/LoadingSpinner'; 
import DashboardLayout from '../components/dashboard/DashboardLayout'; 
import OrdersList from '../components/dashboard/OrdersList'; 
import ProductsList from '../components/dashboard/ProductsList'; 
import AddProductForm from '../components/dashboard/AddProductForm'; 

const imageUrl = "http://localhost:8081";

const DashboardPage = () => {
  const [products, setProducts] = useState(null);
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('orders');
  const navigate = useNavigate();
  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: '', image: null });

  const fetchData = useCallback(async () => {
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
  }, [navigate]);
  
// 💡 NOUVEAU : Fonction pour gérer la mise à jour du statut
  const handleStatusUpdate = useCallback(async (orderId, newStatus) => {
    setLoading(true);
    try {
      // 1. Appel de la fonction d'API pour mettre à jour le statut
      await updateOrderStatus(orderId, newStatus);
      
      // 2. Mettre à jour les données de la page pour refléter le changement
      await fetchData(); 
    } catch (error) {
      console.error(`Error updating status for order ${orderId}:`, error);
      alert(error.message || 'Échec de la mise à jour du statut de la commande.');
      setLoading(false); // S'assurer que le spinner disparaît même en cas d'échec
    }
  }, [fetchData]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    fetchData();
  }, [navigate, fetchData]);

  const handleAddProduct = async (e) => {
    // ... (Logique handleAddProduct existante) ...
  };

  if (loading) {
    return <LoadingSpinner />; // Utilisation du sous-composant
  }

  const renderContent = () => {
    switch (currentView) {
      case 'orders':
        // 💡 MISE À JOUR : Passer handleStatusUpdate à la prop onStatusChange
        return <OrdersList orders={orders} onStatusChange={handleStatusUpdate} />;
      case 'products':
        return <ProductsList products={products} setCurrentView={setCurrentView} imageUrl={imageUrl} />;
      case 'add-product':
        return (
          <AddProductForm
            newProduct={newProduct}
            setNewProduct={setNewProduct}
            onSubmit={handleAddProduct}
            onCancel={() => setCurrentView('products')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <DashboardLayout currentView={currentView} setCurrentView={setCurrentView}>
      {renderContent()}
    </DashboardLayout>
  );
};

export default DashboardPage;