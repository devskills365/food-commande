import React, { useState } from 'react';
import { validateClientByPhone, registerClient } from '../../services/clientService';

const USER_STATUS = {
  INITIAL: 'INITIAL',
  NEW_CLIENT_REQUIRED: 'NEW_CLIENT_REQUIRED',
  AUTHENTICATED: 'AUTHENTICATED',
};

const ClientCheckoutForm = ({ totalAmount, onOrderValidated, onCancel }) => {
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState({ firstName: '', lastName: '', email: '', city: '' });
  const [userStatus, setUserStatus] = useState(USER_STATUS.INITIAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePhoneChange = (e) => {
    setPhone(e.target.value);
    if (userStatus !== USER_STATUS.INITIAL) {
      setUserStatus(USER_STATUS.INITIAL);
      setDetails({ firstName: '', lastName: '', email: '', city: '' });
    }
  };

  const handleDetailChange = (e) => {
    const { name, value } = e.target;
    setDetails((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhoneCheck = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await validateClientByPhone(phone.trim());

      if (result.status === 'NEW_CLIENT') {
        setUserStatus(USER_STATUS.NEW_CLIENT_REQUIRED);
      } else {
        setUserStatus(USER_STATUS.AUTHENTICATED);
        setDetails({
          firstName: result.client.firstName || '',
          lastName: result.client.lastName || '',
          email: result.client.email || '',
          city: result.client.city || '',
        });
        alert(`Bienvenue, ${result.client.firstName || 'Client'} !`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterClient = async () => {
    setError(null);
    setLoading(true);

    try {
      const registerResult = await registerClient({
        phone: phone.trim(),
        firstName: details.firstName,
        lastName: details.lastName,
        email: details.email,
        city: details.city,
      });

      setUserStatus(USER_STATUS.AUTHENTICATED);
      setDetails({
        firstName: registerResult.client.firstName,
        lastName: registerResult.client.lastName,
        email: registerResult.client.email,
        city: registerResult.client.city,
      });

      alert(`Inscription réussie ! Bienvenue, ${registerResult.client.firstName}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalSubmission = () => {
    const orderInfo = {
      customer_name: `${details.firstName} ${details.lastName}`.trim() || 'Client inconnu',
      customer_phone: phone,
      delivery_address: details.city || 'Non précisé',
    };
    onOrderValidated(orderInfo);
  };

  const isReadyForFinalSubmission =
    userStatus === USER_STATUS.AUTHENTICATED ||
    (userStatus === USER_STATUS.NEW_CLIENT_REQUIRED &&
      details.firstName &&
      details.lastName &&
      details.email &&
      details.city);

  return (
    <div className="bg-white p-6 rounded-lg shadow-xl max-w-lg mx-auto">
      <h2 className="text-2xl font-bold mb-4 text-indigo-700">Validation de la Commande</h2>

      <form onSubmit={handlePhoneCheck} className="space-y-4 mb-6 border-b pb-4">
        <label className="block text-sm font-medium text-gray-700">Numéro de Téléphone</label>
        <div className="flex space-x-2">
          <input
            type="tel"
            value={phone}
            onChange={handlePhoneChange}
            required
            disabled={userStatus === USER_STATUS.AUTHENTICATED}
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            placeholder="07XXXXXXXX"
          />
          {userStatus !== USER_STATUS.AUTHENTICATED && (
            <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-500 text-white rounded-md">
              Vérifier
            </button>
          )}
        </div>
      </form>

      {(userStatus === USER_STATUS.NEW_CLIENT_REQUIRED || userStatus === USER_STATUS.AUTHENTICATED) && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {userStatus === USER_STATUS.NEW_CLIENT_REQUIRED && (
              <>
                <input
                  type="text"
                  name="lastName"
                  placeholder="Nom"
                  value={details.lastName}
                  onChange={handleDetailChange}
                  className="border rounded-md p-2"
                />
                <input
                  type="text"
                  name="firstName"
                  placeholder="Prénom"
                  value={details.firstName}
                  onChange={handleDetailChange}
                  className="border rounded-md p-2"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={details.email}
                  onChange={handleDetailChange}
                  className="border rounded-md p-2 col-span-2"
                />
              </>
            )}
            <input
              type="text"
              name="city"
              placeholder="Adresse / Ville"
              value={details.city}
              onChange={handleDetailChange}
              className="border rounded-md p-2 col-span-2"
            />
          </div>

          <div className="text-right pt-4">
            <p className="text-xl font-bold mb-3">Total : {totalAmount} FCFA</p>

            {userStatus === USER_STATUS.NEW_CLIENT_REQUIRED ? (
              <button
                type="button"
                onClick={handleRegisterClient}
                disabled={loading || !isReadyForFinalSubmission}
                className="px-6 py-3 bg-green-600 text-white rounded-md"
              >
                {loading ? 'Inscription...' : 'S’inscrire et continuer'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmission}
                disabled={loading || !isReadyForFinalSubmission}
                className="px-6 py-3 bg-green-600 text-white rounded-md"
              >
                {loading ? 'Traitement...' : 'Valider la commande'}
              </button>
            )}

            <button
              type="button"
              onClick={onCancel}
              className="ml-4 px-6 py-3 bg-gray-400 text-white rounded-md"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-red-500 mt-4">{error}</p>}
    </div>
  );
};

export default ClientCheckoutForm;
