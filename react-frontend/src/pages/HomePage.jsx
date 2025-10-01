import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllSuppliersWithProducts, createOrder } from '../services';

// 💡 Nouveaux imports nécessaires pour le client
import { clientLogout } from '../services/clientService';
import ClientCheckoutForm from '../components/client/ClientCheckoutForm';

// Importation des sous-composants
import PageHeader from '../components/common/PageHeader'; 
import LoadingSpinner from '../components/common/LoadingSpinner'; 
import SuppliersList from '../components/home/SuppliersList';
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa'; 

const imageUrl = "http://localhost:8081";

const HomePage = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  // état minimal pour quantité
  const [orderData, setOrderData] = useState({
    quantity: 1,
  });
  const navigate = useNavigate();

  const scrollRefs = {};

  // Récupération des fournisseurs et produits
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

  // Ouverture modal
  const handleOpenOrderModal = (productId, supplierId, productPrice) => {
    setSelectedProduct({ productId, supplierId, price: productPrice });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setOrderData({ quantity: 1 });
    setSelectedProduct(null);
  };

  // ⚡ Correction : utiliser les infos venant de ClientCheckoutForm
  const handleFinalizeOrder = async (orderInfo) => {
    if (!selectedProduct) return;

    try {
      const order = {
        items: [
          { product_id: selectedProduct.productId, quantity: orderData.quantity }
        ],
        supplier_id: selectedProduct.supplierId,

        // ✅ On prend les données saisies par l’utilisateur
        customer_name: orderInfo.customer_name,
        customer_phone: orderInfo.customer_phone,
        delivery_address: orderInfo.delivery_address,
      };
      
      await createOrder(order);
      alert('Commande passée avec succès !');
      handleCloseModal();
    } catch (err) {
      alert('Échec de la commande : ' + (err.message || 'Erreur inconnue'));
    }
  };

  // Fonctions de défilement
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
        <PageHeader /> 
        <p className="text-lg text-red-600 font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PageHeader /> 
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
            onProductClick={(productId, supplierId, productPrice) => 
              handleOpenOrderModal(productId, supplierId, productPrice)
            }
          />

          {isModalOpen && selectedProduct && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <ClientCheckoutForm
                totalAmount={(selectedProduct.price || 0) * orderData.quantity}
                onOrderValidated={handleFinalizeOrder} // ✅ correction
                onCancel={handleCloseModal}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HomePage;
