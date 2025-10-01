// src/components/client/clientService.jsx
const API_URL = "http://localhost:8081/api"; 

const getClientToken = () => {
    return localStorage.getItem('client_token');
};



export const validateClientByPhone = async (phoneOrClientDetails) => {
    

    let phoneStr;

    if (typeof phoneOrClientDetails === 'string') {
        phoneStr = phoneOrClientDetails;
    } else if (typeof phoneOrClientDetails === 'object' && phoneOrClientDetails !== null && phoneOrClientDetails.phone) {
        // C'est le cas actuel: l'objet complet a été passé, nous extrayons le champ 'phone'.
        phoneStr = phoneOrClientDetails.phone;
    } else {
         // Gestion de l'erreur si l'entrée n'est ni string ni un objet valide
         throw new Error("Veuillez entrer un numéro de téléphone valide (format d'entrée incorrect).");
    }

    // Le trimming est maintenant sûr car phoneStr est une chaîne.
    phoneStr = String(phoneStr).trim();
    

    if (phoneStr.length < 8) {
        throw new Error("Veuillez entrer un numéro de téléphone valide (min 8 chiffres).");
    }
    
    // 💡 AJOUTER CE LOG pour vérifier la donnée avant l'envoi
    console.log("Validation Client: Envoi du téléphone nettoyé:", phoneStr);

    const response = await fetch(`${API_URL}/client/validate`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        // Assurez-vous que l'objet est bien {"phone": "12345678"}
        body: JSON.stringify({ phone: phoneStr }), 
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || `Failed to validate client: ${response.status}`);
    }

    if (data.token) {
        localStorage.setItem('client_token', data.token);
    }

    return data;
};


export const registerClient = async (clientDetails) => {

    if (!clientDetails.phone ) {
        throw new Error("Veuillez entrer un numéro de téléphone valide");
    }

    const response = await fetch(`${API_URL}/client/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            ...clientDetails,
            phone: clientDetails.phone
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || `Failed to register client: ${response.status}`);
    }

    if (data.token) {
        localStorage.setItem('client_token', data.token);
    }

    return data;
};







export const createRecommendation = async ({ productId, rating, comment, orderId }) => {
    const token = getClientToken();
    if (!token) {
        throw new Error("Client not authenticated. Please log in.");
    }

    const response = await fetch(`${API_URL}/client/recommendations`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
            productId: parseInt(productId, 10),
            rating: parseInt(rating, 10),
            comment,
            orderId: orderId ? parseInt(orderId, 10) : undefined,
        }),
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || `Failed to create recommendation: ${response.status}`);
    }

    return data;
};

export const clientLogout = () => {
    localStorage.removeItem('client_token');
};
