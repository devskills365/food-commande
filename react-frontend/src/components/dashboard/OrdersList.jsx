import React from 'react';

// 💡 MODIFICATION CLÉ : Le composant accepte maintenant la fonction onStatusChange
const OrdersList = ({ orders, onStatusChange }) => { 
    // Définir la liste complète et les styles des statuts possibles
    const STATUS_OPTIONS = [
        { value: 'pending', label: 'En attente', style: 'bg-amber-100 text-amber-800' },
        { value: 'en cours', label: 'En cours', style: 'bg-blue-100 text-blue-800' },
        { value: 'prete', label: 'Prête (à retirer)', style: 'bg-purple-100 text-purple-800' },
        { value: 'validée', label: 'Validée', style: 'bg-green-100 text-green-800' },
        { value: 'annulée', label: 'Annulée', style: 'bg-red-100 text-red-800' },
    ];
    
    // Fonction utilitaire pour trouver le style et le label correspondant au statut
    const getStatusInfo = (status) => {
        return STATUS_OPTIONS.find(opt => opt.value === status) || 
               { value: status, label: status.charAt(0).toUpperCase() + status.slice(1), style: 'bg-gray-100 text-gray-800' };
    };

    // Gestionnaire d'événements pour le sélecteur de statut
    const handleSelectChange = (e, orderId) => {
        const newStatus = e.target.value;
        // Vérifier si la fonction de mise à jour est disponible avant de l'appeler
        if (newStatus && onStatusChange) {
            onStatusChange(orderId, newStatus);
        }
    };

    return (
        <section className="space-y-6">
            <h2 className="text-2xl font-semibold text-gray-800">Commandes reçues</h2>
            {orders && orders.length > 0 ? (
                <ul className="space-y-4">
                    {orders.map((order) => {
                        const statusInfo = getStatusInfo(order.status);
                        
                        // 💡 LOGIQUE D'ADAPTATION : Utiliser les données du champ 'client' si elles existent
                        const clientName = order.client?.first_name || order.customer_name || 'Non spécifié';
                        const clientPhone = order.client?.phone || order.customer_phone || 'Non spécifié';
                        // L'adresse de livraison est généralement le champ delivery_address, mais on peut vérifier le client
                        const deliveryAddress = order.delivery_address || order.client?.city || 'Non spécifié';


                        return (
                            <li
                                key={order.id}
                                className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300"
                            >
                                {/* Contenu de la commande */}
                                <div className="flex justify-between items-start mb-3">
                                    <span className="font-semibold text-gray-800">Commande #{order.id}</span>
                                    {/* 💡 Affichage du statut client si authentifié */}
                                    {order.client_id && (
                                        <span className="px-2 py-1 ml-4 text-xs font-semibold rounded bg-indigo-100 text-indigo-800">Client Authentifié</span>
                                    )}
                                    
                                    {/* Conteneur pour l'étiquette et le sélecteur */}
                                    <div className="flex flex-col items-end space-y-2">
                                        {/* Étiquette de statut actuelle (avec les styles basés sur la constante) */}
                                        <span
                                            className={`px-3 py-1 text-sm font-medium rounded-full ${statusInfo.style}`}
                                        >
                                            {statusInfo.label}
                                        </span>
                                        
                                        {/* SÉLECTEUR DE MISE À JOUR */}
                                        <select
                                            value={order.status}
                                            onChange={(e) => handleSelectChange(e, order.id)}
                                            className="p-1 border border-gray-300 rounded-md text-sm cursor-pointer hover:border-blue-500 transition focus:ring focus:ring-blue-200 focus:border-blue-500"
                                            title="Mettre à jour le statut"
                                        >
                                            <option value="" disabled>Changer le statut...</option>
                                            {STATUS_OPTIONS.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                
                                {/* 💡 Affichage des informations client priorisant 'order.client' */}
                                <p className="text-gray-600">Client : **{clientName}**</p>
                                <p className="text-gray-600">Téléphone : {clientPhone}</p>
                                <p className="text-gray-600">Adresse : {deliveryAddress}</p>
                                
                                {/* Détails des articles (Inchangé) */}
                                <h4 className="mt-4 mb-2 text-md font-medium text-gray-700">Articles :</h4>
                                <ul className="list-disc list-inside text-gray-600">
                                    {order.items.map((item, index) => (
                                        <li key={index}>
                                            **{item.quantity}** x Produit #{item.product_id}
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="text-gray-500 italic">Aucune commande reçue pour le moment.</p>
            )}
        </section>
    );
};

export default OrdersList;