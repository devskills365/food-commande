// src/services/api/order.jsx
import { apiFetch } from './base';

/**
 * Récupère toutes les commandes du fournisseur authentifié.
 * @returns {Promise<object[]>} Un tableau d'objets commande.
 */
export const getSupplierOrders = () => {
  return apiFetch('/orders', { method: 'GET' }, true);
};

/**
 * Crée une nouvelle commande (par un client non authentifié, par exemple).
 * @param {object} orderData - Les données de la commande.
 * @returns {Promise<object>} L'objet de la commande créée.
 */
export const createOrder = (orderData) => {
  // Pas d'authentification requise ici
  return apiFetch('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
};

/**
 * Met à jour le statut d'une commande.
 * @param {number} orderId - L'ID de la commande.
 * @param {string} status - Le nouveau statut de la commande.
 * @returns {Promise<object>} L'objet de réponse.
 */
export const updateOrderStatus = (orderId, status) => {
  return apiFetch(`/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  }, true); // Authentification requise pour le fournisseur
};