// src/components/common/PageHeader.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaUserCircle } from 'react-icons/fa';

/**
 * Composant de l'en-tête de la page.
 * Rendu fixe pour rester visible lors du défilement.
 */
const PageHeader = () => {
  const navigate = useNavigate();

  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    // AJOUT DES CLASSES FIXES: 'fixed top-0 w-full'
    <header className="bg-white shadow-md z-10 fixed top-0 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Zone de Gauche: Logo */}
        <div className="flex-shrink-0">
          <Link to="/">
            <h1 className="text-2xl font-extrabold text-indigo-600 tracking-wider">
              Devskills365
            </h1>
          </Link>
        </div>

        {/* Zone de Droite: Icône de Connexion */}
        <div>
          <button
            onClick={handleLoginClick}
            className="p-2 rounded-full text-gray-600 hover:text-indigo-600 hover:bg-gray-100 transition duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            aria-label="Se connecter ou accéder au portail fournisseur"
          >
            <FaUserCircle className="h-6 w-6" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default PageHeader;