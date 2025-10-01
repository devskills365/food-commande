// internal/api/handler_client.go
package api

import (
	"database/sql"
	"fmt"
	"log"
	"multi/internal/database"
	"multi/internal/models"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/dgrijalva/jwt-go"
	"github.com/gin-gonic/gin"
)

// Définir la structure des claims pour les tokens client
type ClientClaims struct {
	ClientID uint `json:"client_id"`
	jwt.StandardClaims
}

// Points constants
const PointsPerRecommendation = 5

func ValidateClient(c *gin.Context) {
	var input struct {
		Phone string `json:"phone" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {

		c.JSON(http.StatusBadRequest, gin.H{
			"error": fmt.Sprintf("Invalid input: %v", err.Error()),
		})
		return
	}

	// 💡 MISE À JOUR IMPORTANTE : Nettoyage de la donnée entrante
	// On supprime les espaces potentiels au début et à la fin.
	input.Phone = strings.TrimSpace(input.Phone)

	// 💡 OPTIONNEL : Ajout d'une validation de longueur minimale côté serveur
	// Pour s'assurer que même si le client contourne la validation JS, on a une barrière.
	if len(input.Phone) < 8 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Le numéro de téléphone doit contenir au moins 8 chiffres.",
		})
		return
	}

	var client models.Client
	// Utilisez le numéro de téléphone nettoyé dans la requête SQL
	query := `SELECT id, phone, first_name, last_name, email, city FROM clients WHERE phone = ?`
	err := database.DB.QueryRow(query, input.Phone).Scan(
		&client.ID, &client.Phone, &client.FirstName, &client.LastName, &client.Email, &client.City,
	)

	if err == sql.ErrNoRows {
		// Client non trouvé → le frontend doit afficher le formulaire d’inscription
		c.JSON(http.StatusOK, gin.H{
			"status": "NEW_CLIENT",
			"phone":  input.Phone,
		})
		return
	} else if err != nil {
		log.Printf("DB query error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Client trouvé → authentification
	token, _ := GenerateClientToken(client.ID)
	c.JSON(http.StatusOK, gin.H{
		"status": "AUTHENTICATED",
		"client": client,
		"token":  token,
	})
}
func RegisterClient(c *gin.Context) {
	var input struct {
		Phone     string `json:"phone" binding:"required"`
		FirstName string `json:"firstName" binding:"required"`
		LastName  string `json:"lastName" binding:"required"`
		Email     string `json:"email"`
		City      string `json:"city"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		// Log l'erreur détaillée pour le débogage côté serveur
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid input: %v", err.Error())})
		return
	}

	// 💡 Nettoyage des données entrantes (BONNE PRATIQUE)
	input.Phone = strings.TrimSpace(input.Phone)
	input.FirstName = strings.TrimSpace(input.FirstName)
	input.LastName = strings.TrimSpace(input.LastName)
	input.Email = strings.TrimSpace(input.Email)
	input.City = strings.TrimSpace(input.City)

	// Validation de base de la longueur du téléphone
	if len(input.Phone) < 8 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Le numéro de téléphone doit contenir au moins 8 chiffres."})
		return
	}

	insertQuery := `INSERT INTO clients (phone, first_name, last_name, email, city) VALUES (?, ?, ?, ?, ?)`
	result, err := database.DB.Exec(insertQuery, input.Phone, input.FirstName, input.LastName, input.Email, input.City)

	if err != nil {
		log.Printf("DB insert error: %v", err)
		if strings.Contains(err.Error(), "Duplicate entry") || strings.Contains(err.Error(), "UNIQUE constraint failed") {
			c.JSON(http.StatusConflict, gin.H{
				"error": "Ce numéro de téléphone ou cet email est déjà enregistré. Veuillez vous connecter.",
			})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{"error": "Échec de l'inscription du client suite à une erreur serveur."})
		return
	}

	id, _ := result.LastInsertId()
	client := models.Client{
		ID:        uint(id),
		Phone:     input.Phone,
		FirstName: input.FirstName,
		LastName:  input.LastName,
		Email:     input.Email,
		City:      input.City,
	}

	token, _ := GenerateClientToken(client.ID)
	c.JSON(http.StatusCreated, gin.H{
		"status": "REGISTERED",
		"client": client,
		"token":  token,
	})
}

// CreateRecommendation gère la création d'une recommandation et l'attribution de points.
func CreateRecommendation(c *gin.Context) {
	clientID, exists := c.Get("clientID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Client not authenticated"})
		return
	}
	cID, ok := clientID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid client ID format"})
		return
	}

	var input models.Recommendation
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid input: %v", err.Error())})
		return
	}

	// 1. Créer la recommandation
	input.ClientID = cID
	input.PointsAwarded = PointsPerRecommendation

	query := `INSERT INTO recommendations (client_id, product_id, rating, comment, points_awarded) VALUES (?, ?, ?, ?, ?)`
	_, err := database.DB.Exec(query, input.ClientID, input.ProductID, input.Rating, input.Comment, input.PointsAwarded)
	if err != nil {
		log.Printf("DB insert error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create recommendation"})
		return
	}

	updatePointsQuery := `
        INSERT INTO client_points (client_id, points) 
        VALUES (?, ?) 
        ON DUPLICATE KEY UPDATE points = points + VALUES(points)
    `
	_, err = database.DB.Exec(updatePointsQuery, input.ClientID, input.PointsAwarded)
	if err != nil {
		log.Printf("DB points update error: %v", err)
		// Ce n'est pas une erreur critique pour la réponse HTTP
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Recommendation created and points awarded",
		"points":  input.PointsAwarded,
	})
}

func AuthClientMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header is missing"})
			c.Abort()
			return
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header format must be 'Bearer <token>'"})
			c.Abort()
			return
		}

		tokenString := parts[1]
		secretKey := os.Getenv("JWT_SECRET_KEY")
		token, err := jwt.ParseWithClaims(tokenString, &ClientClaims{}, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}
			return []byte(secretKey), nil
		})
		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		if claims, ok := token.Claims.(*ClientClaims); ok && token.Valid {
			c.Set("clientID", claims.ClientID)
			c.Next()
			return
		}

		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
		c.Abort()
	}
}

// GenerateClientToken génère un JWT pour l'authentification client.
// REMARQUE: Cette fonction doit être définie ailleurs (probablement à côté de GenerateToken pour les fournisseurs).
func GenerateClientToken(clientID uint) (string, error) {
	secretKey := os.Getenv("JWT_SECRET_KEY")
	claims := ClientClaims{
		ClientID: clientID,
		StandardClaims: jwt.StandardClaims{
			ExpiresAt: time.Now().Add(time.Hour * 24 * 7).Unix(), // Valide 7 jours
			IssuedAt:  time.Now().Unix(),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(secretKey))
}
