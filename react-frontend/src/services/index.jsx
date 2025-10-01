// src/services/index.js

// Importation de toutes les fonctions de gestion de l'API par domaine
import { apiFetch } from './api/base'; 
// Fonctions de base et d'authentification
const API_URL = "http://localhost:8081/api"; 
import {
  getToken,
  setToken,
  removeToken,
} from './api/base';
import {
  registerSupplier,
  loginSupplier,
  logoutSupplier,
} from './api/supplier';

// Fonctions liées aux produits
import {
  getSupplierProducts,
  createProduct,
} from './api/product';

// Fonctions liées aux commandes
// 💡 CORRECTION : Nous n'importons plus updateOrderStatus d'ailleurs car nous la définissons ici.
import {
  getSupplierOrders,
  createOrder,
// updateOrderStatus, // <-- Supprimé
} from './api/order';

// Fonctions publiques
import {
  getSupplierMenu,
  getAllSuppliersWithProducts,
} from './api/public';


// Exportation de toutes les fonctions pour un accès facile
export {
  // Base & Auth
  getToken,
  setToken,
  removeToken,
  registerSupplier,
  loginSupplier,
  logoutSupplier,

  // Products
  getSupplierProducts,
  createProduct,

  // Orders
  getSupplierOrders,
  createOrder,
  // 💡 updateOrderStatus est exporté ci-dessous
  
  // Public
  getSupplierMenu,
  getAllSuppliersWithProducts,
};

/**
 * Met à jour le statut d'une commande spécifique.
 * @param {number} orderId - L'ID de la commande à mettre à jour.
 * @param {string} newStatus - Le nouveau statut ('prete', 'validé', 'annulée', 'en cours').
 * @returns {Promise<object>}
 */
// 💡 DÉFINITION ET EXPORTATION FINALE DE LA FONCTION
// src/services/index.js

export const updateOrderStatus = async (orderId, newStatus) => {
    // Le chemin généré est /api/orders/4
    return apiFetch(`/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
    }, true); 
};


export const updateProduct = async (productId, formData) => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}/products/${productId}`, {
    method: 'PUT', // Utilisation de PUT pour la mise à jour
    headers: {
      'Authorization': `Bearer ${token}`,

    },
    body: formData, // Les données, y compris le fichier image
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || `Erreur de la requête: ${response.status}`);
  }

};