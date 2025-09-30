//src/pages/HomePage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllSuppliersWithProducts, createOrder } from '../services';

// Importation des sous-composants
// NOUVEAU: Importation du composant PageHeader
import PageHeader from '../components/common/PageHeader'; 
import LoadingSpinner from '../components/common/LoadingSpinner'; // Réutilisez le composant 'LoadingSpinner'
import SuppliersList from '../components/home/SuppliersList';
import OrderModal from '../components/home/OrderModal';
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa'; // Garder ici pour le passage aux sous-composants

const imageUrl = "http://localhost:8081";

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

  // Références pour gérer le défilement du carrousel (maintenues ici pour la logique)
  const scrollRefs = {};

  // Logique de récupération des données
  useEffect(() => {
    const fetchSuppliers = async () => {
      setLoading(true);
      try {
        const data = await getAllSuppliersWithProducts();
        setSuppliers(data);
        setError(null);
      } catch (err) {
        setError('Erreur lors du chargement des restaurants.');
        console.error('Failed to fetch suppliers:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSuppliers();
  }, []);

  // Handlers pour la modal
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

  // Fonctions de défilement du carrousel
  const scrollLeft = useCallback((supplierId) => {
    const container = scrollRefs[supplierId];
    if (container) {
      container.scrollBy({ left: -300, behavior: 'smooth' });
    }
  }, [scrollRefs]);

  const scrollRight = useCallback((supplierId) => {
    const container = scrollRefs[supplierId];
    if (container) {
      container.scrollBy({ left: 300, behavior: 'smooth' });
    }
  }, [scrollRefs]);

  if (loading) {
    return <LoadingSpinner text="Chargement des restaurants..." />;
  }
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        {/* Ajouter le header même en cas d'erreur pour la navigation */}
        <PageHeader /> 
        <p className="text-lg text-red-600 font-medium">{error}</p>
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
      <div className="min-h-screen bg-gray-50">
      
      <PageHeader /> 

      {/* AJOUT DE mt-16 (marge supérieure de 4rem, égale à h-16 du header) */}
      <div className="py-8 px-4 sm:px-6 lg:px-8 mt-16"> 
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-800">Trouvez et commandez votre repas !</h1>
            <p className="mt-4 text-lg text-gray-600">Découvrez les menus de nos restaurants partenaires.</p>
          </div>

          <SuppliersList
            suppliers={suppliers}
            imageUrl={imageUrl}
            scrollRefs={scrollRefs}
            scrollLeft={scrollLeft}
            scrollRight={scrollRight}
            onProductClick={handleOpenOrderModal}
          />

          <OrderModal
            isModalOpen={isModalOpen}
            orderData={orderData}
            setOrderData={setOrderData}
            handleOrder={handleOrder}
            handleCloseModal={handleCloseModal}
      />
        </div>
      </div>
    </div>
  );
};

export default HomePage;