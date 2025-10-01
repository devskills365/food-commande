package models

import "time"

// Client représente un utilisateur (consommateur) de la plateforme.
// L'authentification se fait uniquement via le numéro de téléphone.
type Client struct {
	ID        uint      `json:"id"`
	LastName  string    `json:"lastName"`
	FirstName string    `json:"firstName"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone" binding:"required"` // Clé d'identification unique
	City      string    `json:"city"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// ClientInput est utilisé pour l'enregistrement ou la mise à jour (lors de la validation de commande).
type ClientInput struct {
	LastName  string `json:"lastName" binding:"required"`
	FirstName string `json:"firstName" binding:"required"`
	Email     string `json:"email" binding:"required,email"`
	City      string `json:"city"`
}

// Recommendation représente le feedback laissé par un client.
type Recommendation struct {
	ID            uint      `json:"id"`
	ClientID      uint      `json:"clientId"`
	ProductID     uint      `json:"productId" binding:"required"`
	OrderID       uint      `json:"orderId"`
	Rating        int       `json:"rating" binding:"required,min=1,max=5"`
	Comment       string    `json:"comment" binding:"required"`
	PointsAwarded int       `json:"pointsAwarded"`
	CreatedAt     time.Time `json:"createdAt"`
}

// ClientPoints est une structure pour suivre les points de fidélité.
type ClientPoints struct {
	ClientID uint `json:"clientId"`
	Points   int  `json:"points"`
}
