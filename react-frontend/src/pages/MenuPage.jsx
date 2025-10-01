import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { getSupplierMenu, createOrder } from '../services';

// 💡 Nouveaux imports
import ClientCheckoutForm from '../components/client/ClientCheckoutForm'; 

// URL de base pour les images (si vous en utilisez ici)
const imageUrl = "http://localhost:8081";

const MenuPage = () => {
  const { slug } = useParams(); 
  const [supplier, setSupplier] = useState(null);
  const [menu, setMenu] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cart, setCart] = useState([]);
  
  // 💡 SUPPRIMER customerInfo car il est géré par ClientCheckoutForm
  /*
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    address: '',
  });
  */

  // Calcul du total (utilisons useMemo pour optimiser)
  const totalAmount = useMemo(() => {
    return cart.reduce((total, item) => {
      const product = menu.find(p => p.id === item.product_id);
      if (product) {
        return total + product.price * item.quantity;
      }
      return total;
    }, 0);
  }, [cart, menu]);


  const handleAddToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.product_id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      // Assurez-vous que l'objet contient les informations nécessaires si elles ne sont pas dans le 'cart'
      return [...prevCart, { product_id: product.id, quantity: 1, price: product.price }];
    });
  };

  // 💡 SUPPRIMER handleInfoChange (géré par ClientCheckoutForm)
  // const handleInfoChange = (e) => { ... };

  // 💡 NOUVEAU HANDLER : Appelé par ClientCheckoutForm après l'identification et le paiement
  const handleFinalizeOrder = async (orderInfo) => {
    if (cart.length === 0 || !supplier) return;

    setIsLoading(true);
    try {
      const orderData = {
        supplier_id: supplier.id,
        // 💡 ADAPTATION : Ces champs sont désormais gérés par le backend (via le JWT client) ou passés
        // Pour l'API createOrder existante, nous utilisons des placeholders:
        customer_name: 'Client Authentifié', 
        customer_phone: '0000000000', 
        delivery_address: 'Adresse de commande (via ClientCheckoutForm)', 
        items: cart.map(item => ({ product_id: item.product_id, quantity: item.quantity })),
      };

      await createOrder(orderData);
      alert('Commande passée avec succès !');
      setCart([]);
      // 💡 Pas besoin de réinitialiser customerInfo
    } catch (err) {
      alert('Erreur lors de la commande. Veuillez réessayer.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // 💡 SUPPRIMER handleSubmitOrder (remplacé par handleFinalizeOrder)
  // const handleSubmitOrder = async (e) => { ... };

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
  }, [slug]); 

  // ... (Logique de rendu de chargement, erreur, et supplier non trouvé inchangée) ...

  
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


  return (
    <div className="container mx-auto p-4 flex flex-col lg:flex-row gap-8">
      {/* Colonne de gauche : Menu et Produits (Identique) */}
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

      {/* Colonne de droite : Panier et Formulaire de commande (MODIFIÉ) */}
      <div className="lg:w-1/3 bg-white p-6 rounded-lg shadow-md sticky top-4 h-fit">
        <h2 className="text-3xl font-bold mb-4">Votre commande</h2>
        {cart.length === 0 ? (
          <p className="text-gray-500">Votre panier est vide.</p>
        ) : (
          <div>
                {/* Affichage des articles du panier (Identique) */}
                {cart.map((item) => (
                  <div key={item.product_id} className="flex justify-between items-center mb-2 border-b pb-2">
                    <span>{item.quantity} x {menu.find(p => p.id === item.product_id).name}</span>
                    <span>{(menu.find(p => p.id === item.product_id).price * item.quantity).toFixed(2)} CFA</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold text-xl mt-4 border-t pt-4">
                  <span>Total :</span>
                  <span>{totalAmount.toFixed(2)} CFA</span>
                </div>
          </div>
        )}

        {/* 💡 REMPLACEMENT : Utilisation du ClientCheckoutForm */}
        {cart.length > 0 && (
          <div className="mt-8">
            <ClientCheckoutForm
              totalAmount={totalAmount.toFixed(2)}
              onOrderValidated={handleFinalizeOrder}
              // Pas de onCancel ici car le formulaire est intégré à la page
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuPage;