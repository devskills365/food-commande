// src/services/api/product.js
import { apiFetch } from './base';

/**
 * Récupère tous les produits du fournisseur authentifié.
 * @returns {Promise<object[]>} Un tableau d'objets produit.
 */
export const getSupplierProducts = () => {
  // L'authentification est gérée par apiFetch
  return apiFetch('/products', { method: 'GET' }, true);
};

/**
 * Crée un nouveau produit pour le fournisseur authentifié, avec support pour l'upload d'image.
 * @param {FormData} formData - Les données du produit (name, description, price, image).
 * @returns {Promise<object>} L'objet de réponse.
 */
export const createProduct = (formData) => {
  // apiFetch gère la suppression du 'Content-Type' pour FormData
  return apiFetch('/products', {
    method: 'POST',
    body: formData, // Envoyer FormData directement
  }, true);
};

