
//src/components/dashboard/Dashboard.jsx
import React from 'react';

const DashboardLayout = ({ currentView, setCurrentView, children }) => {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Tableau de bord Fournisseur</h1>
        
        {/* Navigation/Onglets */}
        <div className="flex space-x-4 mb-8">
          <button
            onClick={() => setCurrentView('orders')}
            className={`px-6 py-2.5 rounded-md font-medium transition-all duration-200 ${
              currentView === 'orders'
                ? 'bg-blue-500 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            Commandes
          </button>
          <button
            onClick={() => setCurrentView('products')}
            className={`px-6 py-2.5 rounded-md font-medium transition-all duration-200 ${
              currentView === 'products'
                ? 'bg-blue-500 text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            Produits
          </button>
        </div>

        {/* Contenu de la vue actuelle */}
        {children}
      </div>
    </div>
  );
};

export default DashboardLayout;