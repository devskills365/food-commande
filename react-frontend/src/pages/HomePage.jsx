// src/pages/HomePage.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const HomePage = () => {
  const [slug, setSlug] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (slug) {
      navigate(`/menu/${slug}`);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-gray-800">
          Bienvenue sur l'Application de Commande
        </h1>
        <p className="mt-4 text-xl text-gray-600">
          Trouvez et commandez facilement les plats de votre restaurant préféré.
        </p>
      </div>
      
      <form onSubmit={handleSearch} className="mt-8 w-full max-w-lg">
        <label htmlFor="restaurant-slug" className="block text-gray-700 text-lg font-semibold mb-2 text-center">
          Entrez le code de votre restaurant :
        </label>
        <div className="flex items-center bg-white rounded-full shadow-lg overflow-hidden">
          <input
            type="text"
            id="restaurant-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Ex: mon-resto-cool"
            className="w-full px-6 py-4 text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 rounded-l-full transition-shadow"
            required
          />
          <button
            type="submit"
            className="bg-blue-600 text-white font-bold py-4 px-8 hover:bg-blue-700 transition-colors"
          >
            Go !
          </button>
        </div>
      </form>
    </div>
  );
};

export default HomePage;