package api

import (
	"os"
	"time"

	"github.com/dgrijalva/jwt-go"
)

// Claims personnalisés pour inclure l'ID du fournisseur
type SupplierClaims struct {
	SupplierID uint `json:"supplier_id"`
	jwt.StandardClaims
}

// GenerateToken crée un nouveau jeton JWT pour un fournisseur
func GenerateToken(supplierID uint) (string, error) {
	// 1. Définir les informations à inclure dans le jeton
	claims := &SupplierClaims{
		SupplierID: supplierID,
		StandardClaims: jwt.StandardClaims{
			ExpiresAt: time.Now().Add(time.Hour * 24).Unix(), // Expiration dans 24 heures
			IssuedAt:  time.Now().Unix(),
		},
	}

	// 2. Créer le jeton avec l'algorithme de signature et les claims
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	// 3. Signer le jeton avec notre clé secrète
	secretKey := os.Getenv("JWT_SECRET_KEY")
	tokenString, err := token.SignedString([]byte(secretKey))
	if err != nil {
		return "", err
	}

	return tokenString, nil
}
