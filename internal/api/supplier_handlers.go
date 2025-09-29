// supplier_handler.go
package api

import (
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

// CreateSupplier crée un nouveau fournisseur avec slug unique
func CreateSupplier(c *gin.Context) {
	var input struct {
		Name     string `json:"name" binding:"required"`
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	newSupplier := models.Supplier{
		Name:  input.Name,
		Email: input.Email,
	}

	// Hash du mot de passe
	if err := newSupplier.HashPassword(input.Password); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// Générer un slug unique
	newSupplier.URLSlug = generateUniqueSlug(input.Name)

	// Insertion en base
	query := `INSERT INTO suppliers (name, url_slug, email, password_hash, created_at)
	          VALUES (?, ?, ?, ?, NOW())`
	result, err := database.DB.Exec(query, newSupplier.Name, newSupplier.URLSlug, newSupplier.Email, newSupplier.PasswordHash)
	if err != nil {
		log.Printf("DB insert error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create supplier"})
		return
	}

	// Récupérer l'ID et CreatedAt
	id, _ := result.LastInsertId()
	newSupplier.ID = uint(id)
	newSupplier.PasswordHash = ""
	newSupplier.CreatedAt = time.Now() // approximatif, la DB le gère

	c.JSON(http.StatusCreated, newSupplier)
}

// generateUniqueSlug crée un slug unique en ajoutant un suffixe numérique si nécessaire
func generateUniqueSlug(name string) string {
	baseSlug := strings.ToLower(strings.TrimSpace(name))
	baseSlug = strings.ReplaceAll(baseSlug, " ", "-")
	baseSlug = strings.ReplaceAll(baseSlug, "_", "-")

	slug := baseSlug
	counter := 1

	for {
		var exists int
		err := database.DB.QueryRow("SELECT COUNT(*) FROM suppliers WHERE url_slug = ?", slug).Scan(&exists)
		if err != nil {
			log.Println("Error checking slug uniqueness:", err)
			break
		}
		if exists == 0 {
			break
		}
		slug = fmt.Sprintf("%s-%d", baseSlug, counter)
		counter++
	}

	return slug
}

// LoginSupplier gère la connexion d'un fournisseur et renvoie un JWT
func LoginSupplier(c *gin.Context) {
	var loginDetails struct {
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&loginDetails); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var supplier models.Supplier
	query := "SELECT id, email, password_hash FROM suppliers WHERE email = ?"
	row := database.DB.QueryRow(query, loginDetails.Email)
	err := row.Scan(&supplier.ID, &supplier.Email, &supplier.PasswordHash)
	if err != nil {
		log.Printf("Login failed for email %s: %v", loginDetails.Email, err)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	if err := supplier.CheckPassword(loginDetails.Password); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	token, err := GenerateToken(supplier.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Login successful", "token": token})
}

// AuthMiddleware vérifie le JWT et ajoute l'ID du fournisseur au contexte
func AuthMiddleware() gin.HandlerFunc {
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
		token, err := jwt.ParseWithClaims(tokenString, &SupplierClaims{}, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
			}
			return []byte(secretKey), nil
		})
		if err != nil || !token.Valid {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
			c.Abort()
			return
		}

		if claims, ok := token.Claims.(*SupplierClaims); ok && token.Valid {
			c.Set("supplierID", claims.SupplierID)
			c.Next()
			return
		}

		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
		c.Abort()
	}
}

// GetSupplierProfile retourne le profil du fournisseur authentifié
func GetSupplierProfile(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	var supplier models.Supplier
	query := "SELECT id, name, url_slug, email, created_at FROM suppliers WHERE id = ?"
	err := database.DB.QueryRow(query, supplierID).Scan(
		&supplier.ID,
		&supplier.Name,
		&supplier.URLSlug,
		&supplier.Email,
		&supplier.CreatedAt,
	)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Supplier profile not found"})
		return
	}

	c.JSON(http.StatusOK, supplier)
}
