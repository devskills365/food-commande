import React, { useState, useEffect } from 'react';

// Le composant est similaire à AddProductForm mais pré-remplit les champs
const EditProductForm = ({ productToEdit, setProductToEdit, onSubmit, onCancel, imageUrl }) => {
    // Nous utilisons setProductToEdit directement depuis le composant parent (DashboardPage)
    // pour que l'état de DashboardPage soit mis à jour directement.

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProductToEdit(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e) => {
        // Stocker le fichier dans l'état (pas le chemin)
        setProductToEdit(prev => ({ ...prev, image: e.target.files[0] }));
    };

    const handlePriceChange = (e) => {
        const value = e.target.value;
        // Permettre la saisie d'un nombre décimal
        if (value === '' || /^\d*(\.\d{0,2})?$/.test(value)) {
            setProductToEdit(prev => ({ ...prev, price: value }));
        }
    };
    
    // Afficher l'image actuelle ou le nouvel aperçu
    const previewImage = productToEdit.image 
        ? URL.createObjectURL(productToEdit.image) 
        : productToEdit.currentImageURL 
            ? imageUrl + productToEdit.currentImageURL
            : null;

    return (
        <div className="bg-white p-6 rounded-lg shadow-xl max-w-lg mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-gray-800">Modifier le Produit</h2>
            <form onSubmit={onSubmit} className="space-y-4">
                
                {/* Champ Nom */}
                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom du produit</label>
                    <input
                        type="text"
                        name="name"
                        id="name"
                        value={productToEdit.name}
                        onChange={handleChange}
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                    />
                </div>

                {/* Champ Description */}
                <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea
                        name="description"
                        id="description"
                        value={productToEdit.description}
                        onChange={handleChange}
                        rows="3"
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                    ></textarea>
                </div>

                {/* Champ Prix */}
                <div>
                    <label htmlFor="price" className="block text-sm font-medium text-gray-700">Prix (€)</label>
                    <input
                        type="text"
                        name="price"
                        id="price"
                        value={productToEdit.price}
                        onChange={handlePriceChange}
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                    />
                </div>

                {/* Champ Image */}
                <div>
                    <label htmlFor="image" className="block text-sm font-medium text-gray-700">Image du produit (Optionnel, remplacera l'ancienne)</label>
                    <input
                        type="file"
                        name="image"
                        id="image"
                        accept=".jpg, .jpeg, .png"
                        onChange={handleImageChange}
                        className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                    
                    {/* Aperçu de l'image */}
                    {previewImage && (
                        <div className="mt-4">
                            <p className="text-sm text-gray-600 mb-2">Image actuelle/nouvel aperçu:</p>
                            <img src={previewImage} alt="Product Preview" className="h-32 w-32 object-cover rounded-md border border-gray-200" />
                        </div>
                    )}
                </div>

                {/* Boutons d'action - Corrigé */}
                <div className="flex justify-end space-x-3 pt-4">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 transition-colors"
                    >
                        Sauvegarder les modifications
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditProductForm;