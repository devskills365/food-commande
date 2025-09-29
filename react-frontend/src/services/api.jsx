// src/services/api.js

const API_BASE_URL = 'http://localhost:8080/api';

// Helper function to get the authentication token from local storage
const getToken = () => localStorage.getItem('token');

// --- Functions related to Suppliers and Authentication ---

/**
 * Enregistre un nouveau fournisseur.
 * @param {object} supplierData - Les données du fournisseur.
 * @returns {Promise<object>} L'objet de réponse.
 */
export const registerSupplier = async (supplierData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/suppliers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(supplierData),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to register supplier');
    }
    return data;
  } catch (error) {
    console.error('Error during registration:', error);
    throw error;
  }
};

/**
 * Connecte un fournisseur et stocke le jeton JWT.
 * @param {object} credentials - L'email et le mot de passe du fournisseur.
 * @returns {Promise<object>} L'objet de réponse contenant le token.
 */
export const loginSupplier = async (credentials) => {
  try {
    const response = await fetch(`${API_BASE_URL}/suppliers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Invalid credentials');
    }
    localStorage.setItem('token', data.token);
    return data;
  } catch (error) {
    console.error('Error during login:', error);
    throw error;
  }
};

// --- Functions related to Products ---

/**
 * Récupère tous les produits du fournisseur authentifié.
 */
export const getSupplierProducts = async () => {
  const token = getToken();
  if (!token) {
    throw new Error("Authentification requise.");
  }
  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch products');
    }
    return data;
  } catch (error) {
    console.error('Error fetching products:', error);
    throw error;
  }
};

/**
 * Crée un nouveau produit pour le fournisseur authentifié.
 * @param {object} productData - Les données du produit.
 * @returns {Promise<object>} L'objet de réponse.
 */
export const createProduct = async (productData) => {
  const token = getToken();
  if (!token) {
    throw new Error("Authentification requise.");
  }

  try {
    const response = await fetch(`${API_BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(productData),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Échec de la création du produit.');
    }
    return data;
  } catch (error) {
    console.error('Erreur lors de la création du produit:', error);
    throw error;
  }
};

// --- Functions related to Orders ---

/**
 * Récupère toutes les commandes du fournisseur authentifié.
 */
export const getSupplierOrders = async () => {
  const token = getToken();
  if (!token) {
    throw new Error("Authentification requise.");
  }
  try {
    const response = await fetch(`${API_BASE_URL}/orders`, {
      headers: {
        'Authorization': `Bearer ${token}`
      },
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch orders');
    }
    return data;
  } catch (error) {
    console.error('Error fetching orders:', error);
    throw error;
  }
};

/**
 * Crée une nouvelle commande.
 * @param {object} orderData - Les données de la commande.
 * @returns {Promise<object>} L'objet de la commande créée.
 */
export const createOrder = async (orderData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create order');
    }
    return data;
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
};

/**
 * Met à jour le statut d'une commande.
 * @param {number} orderId - L'ID de la commande.
 * @param {string} status - Le nouveau statut de la commande.
 * @returns {Promise<object>} L'objet de réponse.
 */
export const updateOrderStatus = async (orderId, status) => {
  const token = getToken();
  if (!token) {
    throw new Error("Authentification requise.");
  }
  try {
    const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to update order status');
    }
    return data;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
};

// --- Public Functions ---

/**
 * Récupère les informations d'un fournisseur et son menu pour un client.
 * @param {string} slug - Le slug de l'URL du fournisseur.
 * @returns {Promise<object>} Les données du fournisseur et son menu.
 */
export const getSupplierMenu = async (slug) => {
  try {
    const response = await fetch(`${API_BASE_URL}/menu/${slug}`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch menu');
    }
    return data;
  } catch (error) {
    console.error('There was a problem with the fetch operation:', error);
    throw error;
  }
};

// src/services/api.js

// ... (fonctions existantes)

/**
 * Récupère tous les fournisseurs et leurs produits associés.
 * @returns {Promise<object[]>} Un tableau d'objets fournisseur avec une liste de produits.
 */
export const getAllSuppliersWithProducts = async () => {
    try {
        // Nouvelle route API pour la page d'accueil
        const response = await fetch(`${API_BASE_URL}/suppliers-with-products`);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch suppliers and products.');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching suppliers with products:', error);
        throw error;
    }
};