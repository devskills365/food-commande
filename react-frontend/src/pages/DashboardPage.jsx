import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSupplierProducts, getSupplierOrders, createProduct, updateOrderStatus, updateProduct } from '../services'; 

import LoadingSpinner from '../components/common/LoadingSpinner'; 
import DashboardLayout from '../components/dashboard/DashboardLayout'; 
import OrdersList from '../components/dashboard/OrdersList'; 
import ProductsList from '../components/dashboard/ProductsList'; 
import AddProductForm from '../components/dashboard/AddProductForm'; 
import EditProductForm from '../components/dashboard/EditProductForm'; 

const imageUrl = "http://localhost:8081";

const DashboardPage = () => {
  const [products, setProducts] = useState(null);
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('orders');
  const navigate = useNavigate();
  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: '', image: null });

  const [productToEdit, setProductToEdit] = useState(null); 

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [productsData, ordersData] = await Promise.all([
        getSupplierProducts(),
        getSupplierOrders(),
      ]);
      setProducts(Array.isArray(productsData) ? productsData : []);

      // 💡 ADAPTATION CLÉ : Normaliser les données des commandes pour OrdersList
      const normalizedOrders = Array.isArray(ordersData) ? ordersData.map(order => {
        // Si le backend n'a pas inclus l'objet 'client' pour les commandes authentifiées,
        // nous allons le créer à partir des champs existants pour que OrdersList fonctionne.
        
        // Si le client est authentifié (client_id est présent) mais que l'objet client est vide
        // Nous utilisons les infos de la commande pour remplir l'objet 'client' que OrdersList attend.
        if (order.client_id && (!order.client || !order.client.first_name)) {
            // Cette logique est une béquille en attendant que le backend retourne le client complet
            // Le nom est souvent combiné dans customer_name
            const nameParts = order.customer_name ? order.customer_name.split(' ') : ['', ''];
            
            return {
                ...order,
                client: { // Crée l'objet client
                    id: order.client_id,
                    first_name: nameParts[0],
                    last_name: nameParts.slice(1).join(' '),
                    phone: order.customer_phone,
                    // Note: L'email n'est pas disponible ici, mais cela corrige le nom et le téléphone.
                }
            };
        }
        return order;
      }) : [];

      setOrders(normalizedOrders);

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
  

  const handleStatusUpdate = useCallback(async (orderId, newStatus) => {
    setLoading(true);
    try {
      await updateOrderStatus(orderId, newStatus);
      await fetchData(); 
    } catch (error) {
      console.error(`Error updating status for order ${orderId}:`, error);
      alert(error.message || 'Échec de la mise à jour du statut de la commande.');
      setLoading(false);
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
    e.preventDefault();
    setLoading(true);
    try {
        await createProduct(newProduct);
        setNewProduct({ name: '', description: '', price: '', image: null });
        await fetchData();
        setCurrentView('products');
    } catch (error) {
        console.error('Error creating product:', error);
        alert(error.message || "Échec de l'ajout du produit.");
        setLoading(false); 
    }
  };

  const startEditProduct = (product) => {
    setProductToEdit({
        ...product,
        price: product.price.toString(),
        currentImageURL: product.image_url,
        image: null
    });
    setCurrentView('edit-product');
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!productToEdit) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('name', productToEdit.name);
      formData.append('description', productToEdit.description);
      formData.append('price', productToEdit.price);
      
      if (productToEdit.image) {
          formData.append('image', productToEdit.image);
      }
      
      await updateProduct(productToEdit.id, formData);

      setProductToEdit(null);
      await fetchData();
      setCurrentView('products');

    } catch (error) {
      console.error('Error updating product:', error);
      alert(error.message || "Échec de la mise à jour du produit.");
      setLoading(false);
    }
  };


  if (loading) {
    return <LoadingSpinner />;
  }

  const renderContent = () => {
    switch (currentView) {
      case 'orders':
        return <OrdersList orders={orders} onStatusChange={handleStatusUpdate} />;
      case 'products':
        return <ProductsList products={products} setCurrentView={setCurrentView} imageUrl={imageUrl} onEdit={startEditProduct} />;
      case 'add-product':
        return (
          <AddProductForm
            newProduct={newProduct}
            setNewProduct={setNewProduct}
            onSubmit={handleAddProduct}
            onCancel={() => setCurrentView('products')}
          />
        );
      case 'edit-product':
        if (!productToEdit) {
            setCurrentView('products');
            return null;
        }
        return (
          <EditProductForm
            productToEdit={productToEdit}
            setProductToEdit={setProductToEdit}
            onSubmit={handleUpdateProduct}
            onCancel={() => setCurrentView('products')}
            imageUrl={imageUrl}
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