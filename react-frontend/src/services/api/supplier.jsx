// src/services/api/supplier.js
import { apiFetch, setToken, removeToken } from './base';

/**
 * Enregistre un nouveau fournisseur.
 * @param {object} supplierData - Les données du fournisseur.
 * @returns {Promise<object>} L'objet de réponse.
 */
export const registerSupplier = (supplierData) => {
  return apiFetch('/suppliers', {
    method: 'POST',
    body: JSON.stringify(supplierData),
  });
};

/**
 * Connecte un fournisseur et stocke le jeton JWT.
 * @param {object} credentials - L'email et le mot de passe du fournisseur.
 * @returns {Promise<object>} L'objet de réponse contenant le token.
 */
export const loginSupplier = async (credentials) => {
  const data = await apiFetch('/suppliers/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  
  if (data.token) {
    setToken(data.token);
  }
  return data;
};

/**
 * Déconnecte l'utilisateur.
 */
export const logoutSupplier = () => {
  removeToken();
};

// ... autres fonctions spécifiques au fournisseur