// src/services/api/public.js
import { apiFetch } from './base';

/**
 * Récupère les informations d'un fournisseur et son menu pour un client.
 * @param {string} slug - Le slug de l'URL du fournisseur.
 * @returns {Promise<object>} Les données du fournisseur et son menu.
 */
export const getSupplierMenu = (slug) => {
  return apiFetch(`/menu/${slug}`);
};

/**
 * Récupère tous les fournisseurs et leurs produits associés.
 * @returns {Promise<object[]>} Un tableau d'objets fournisseur avec une liste de produits.
 */
export const getAllSuppliersWithProducts = () => {
  return apiFetch('/suppliers-with-products');
};