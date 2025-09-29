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

func CreateSupplier(c *gin.Context) {
	var input struct {
		Name        string `json:"name" binding:"required"`
		Email       string `json:"email" binding:"required,email"`
		Password    string `json:"password" binding:"required"`
		Description string `json:"description" binding:"required"`
		Address     string `json:"address" binding:"required"`
		Phone       string `json:"phone" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	newSupplier := models.Supplier{
		Name:        input.Name,
		Email:       input.Email,
		Description: input.Description,
		Address:     input.Address,
		Phone:       input.Phone,
	}

	// Hash du mot de passe
	if err := newSupplier.HashPassword(input.Password); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// Générer un slug unique
	newSupplier.URLSlug = generateUniqueSlug(input.Name)

	// Insertion en base
	query := `INSERT INTO suppliers (name, url_slug, email, password_hash, description, address, phone, created_at)
	          VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`
	result, err := database.DB.Exec(query, newSupplier.Name, newSupplier.URLSlug, newSupplier.Email, newSupplier.PasswordHash, newSupplier.Description, newSupplier.Address, newSupplier.Phone)
	if err != nil {
		log.Printf("DB insert error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create supplier"})
		return
	}

	// Récupérer l'ID et CreatedAt
	id, _ := result.LastInsertId()
	var createdAt time.Time
	err = database.DB.QueryRow(`SELECT created_at FROM suppliers WHERE id = ?`, id).Scan(&createdAt)
	if err != nil {
		log.Printf("DB query error: %v", err)
	}
	newSupplier.ID = uint(id)
	newSupplier.CreatedAt = createdAt
	newSupplier.PasswordHash = ""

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

// internal/api/supplier_handler.go

// --- Nouvelle fonction optimisée pour récupérer les fournisseurs avec leurs produits ---
func GetAllSuppliersWithProducts(c *gin.Context) {
	tx, err := database.DB.Begin()
	if err != nil {
		log.Println("Failed to begin transaction:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get data"})
		return
	}
	defer tx.Rollback()

	// 1. Retrieve all suppliers and store them in a map of pointers
	// ✅ Updated the query to include 'url_slug'
	rows, err := tx.Query("SELECT id, name, url_slug, description, address, phone FROM suppliers")
	if err != nil {
		log.Println("Failed to query suppliers:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve suppliers"})
		return
	}
	defer rows.Close()

	suppliersMap := make(map[uint]*models.Supplier)
	var suppliersList []*models.Supplier
	for rows.Next() {
		var s models.Supplier
		// ✅ Updated the scan to include '&s.URLSlug'
		if err := rows.Scan(&s.ID, &s.Name, &s.URLSlug, &s.Description, &s.Address, &s.Phone); err != nil {
			log.Println("Failed to scan supplier row:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve suppliers"})
			return
		}
		s.Products = []models.Product{}
		suppliersMap[s.ID] = &s
		suppliersList = append(suppliersList, &s)
	}

	// 2. Retrieve all products in a single query
	productRows, err := tx.Query("SELECT id, supplier_id, name, description, price, image_url FROM products")
	if err != nil {
		log.Println("Failed to query products:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve products"})
		return
	}
	defer productRows.Close()

	// 3. Associate products with their suppliers in memory using pointers
	for productRows.Next() {
		var p models.Product
		if err := productRows.Scan(&p.ID, &p.SupplierID, &p.Name, &p.Description, &p.Price, &p.ImageURL); err != nil {
			log.Println("Failed to scan product row:", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve products"})
			return
		}
		if supplier, ok := suppliersMap[p.SupplierID]; ok {
			supplier.Products = append(supplier.Products, p)
		}
	}

	// 4. Use the list of pointers for the final result
	var resultSuppliers []models.Supplier
	for _, s := range suppliersList {
		resultSuppliers = append(resultSuppliers, *s)
	}

	if err := tx.Commit(); err != nil {
		log.Println("Failed to commit transaction:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to finalize data retrieval"})
		return
	}

	c.JSON(http.StatusOK, resultSuppliers)
}
