// src/services/api/base.js

const API_BASE_URL = 'http://localhost:8081/api';

/**
 * Récupère le jeton d'authentification.
 * @returns {string|null} Le jeton JWT.
 */
export const getToken = () => localStorage.getItem('token');

/**
 * Définit le jeton d'authentification.
 * @param {string} token - Le jeton JWT.
 */
export const setToken = (token) => localStorage.setItem('token', token);

/**
 * Supprime le jeton d'authentification.
 */
export const removeToken = () => localStorage.removeItem('token');

/**
 * Fonction d'aide généralisée pour les appels fetch.
 * @param {string} endpoint - Le chemin de l'API (ex: '/products').
 * @param {object} options - Options de fetch (method, body, headers, etc.).
 * @param {boolean} requiresAuth - Indique si un jeton d'authentification est requis.
 * @returns {Promise<object>} L'objet de réponse parsé.
 */
export const apiFetch = async (endpoint, options = {}, requiresAuth = false) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getToken();

  // 1. Gestion des en-têtes
  const headers = {
    ...options.headers,
  };

  if (options.body instanceof FormData) {
    // Les FormData ne doivent pas avoir de 'Content-Type: application/json'
    delete headers['Content-Type'];
  } else if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAuth) {
    if (!token) {
      throw new Error('Authentification requise. Jeton manquant.');
    }
    headers['Authorization'] = `Bearer ${token}`;
  }

  // 2. Préparation des options
  const finalOptions = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, finalOptions);

    // Tenter de parser le corps de la réponse pour les erreurs et les succès JSON
    let data;
    try {
      data = await response.json();
    } catch (e) {
      // Le corps n'est pas du JSON (ex: 204 No Content), renvoyer une réponse vide
      if (response.ok) return {}; 
      data = { error: response.statusText || 'Erreur inconnue.' };
    }

    // 3. Gestion des erreurs HTTP (statut >= 400)
    if (!response.ok) {
      const errorMessage = data.error || data.message || `Erreur lors de l'appel à ${endpoint} (Statut: ${response.status})`;
      // Vous pouvez inclure le statut ou d'autres détails dans l'erreur levée
      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }

    // 4. Succès
    return data;
  } catch (error) {
    // 5. Gestion des erreurs réseau (ex: le serveur est hors ligne)
    console.error(`Erreur d'API pour ${url}:`, error);
    throw error;
  }
};