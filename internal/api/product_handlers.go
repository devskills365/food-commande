package api

import (
	"multi/internal/database"
	"multi/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// CreateProduct gère la création d'un nouveau produit pour un fournisseur
func CreateProduct(c *gin.Context) {
	// Récupère l'ID du fournisseur à partir du contexte du middleware
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	var newProduct models.Product
	if err := c.ShouldBindJSON(&newProduct); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Assigne l'ID du fournisseur au produit
	newProduct.SupplierID = uint(supplierID.(uint))

	// Insère le nouveau produit dans la base de données
	query := `INSERT INTO products (supplier_id, name, description, price, image_url) VALUES (?, ?, ?, ?, ?)`
	result, err := database.DB.Exec(query, newProduct.SupplierID, newProduct.Name, newProduct.Description, newProduct.Price, newProduct.ImageURL)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create product"})
		return
	}

	id, _ := result.LastInsertId()
	newProduct.ID = uint(id)

	c.JSON(http.StatusCreated, newProduct)
}

// UpdateProduct gère la modification d'un produit existant
func UpdateProduct(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	productID := c.Param("id")
	var updatedProduct models.Product
	if err := c.ShouldBindJSON(&updatedProduct); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Vérifie si le produit appartient bien au fournisseur authentifié
	var existingProduct models.Product
	err := database.DB.QueryRow("SELECT supplier_id FROM products WHERE id = ?", productID).Scan(&existingProduct.SupplierID)
	if err != nil || existingProduct.SupplierID != uint(supplierID.(uint)) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Product not found or access denied"})
		return
	}

	// Met à jour les informations du produit
	query := `UPDATE products SET name = ?, description = ?, price = ?, image_url = ? WHERE id = ?`
	_, err = database.DB.Exec(query, updatedProduct.Name, updatedProduct.Description, updatedProduct.Price, updatedProduct.ImageURL, productID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update product"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Product updated successfully"})
}

// DeleteProduct gère la suppression d'un produit
func DeleteProduct(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	productID := c.Param("id")

	// Vérifie si le produit appartient bien au fournisseur
	var existingProduct models.Product
	err := database.DB.QueryRow("SELECT supplier_id FROM products WHERE id = ?", productID).Scan(&existingProduct.SupplierID)
	if err != nil || existingProduct.SupplierID != uint(supplierID.(uint)) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Product not found or access denied"})
		return
	}

	// Supprime le produit
	_, err = database.DB.Exec("DELETE FROM products WHERE id = ?", productID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete product"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Product deleted successfully"})
}

// GetSupplierProducts gère la récupération de tous les produits d'un fournisseur
func GetSupplierProducts(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	// Convertir l'ID du fournisseur en un type utilisable par la requête SQL
	sID := uint(supplierID.(uint))

	// Requête pour sélectionner tous les produits du fournisseur
	rows, err := database.DB.Query("SELECT id, name, description, price, image_url FROM products WHERE supplier_id = ?", sID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve products"})
		return
	}
	defer rows.Close()

	var products []models.Product
	for rows.Next() {
		var p models.Product
		// Scan les valeurs des colonnes dans la structure Product
		if err := rows.Scan(&p.ID, &p.Name, &p.Description, &p.Price, &p.ImageURL); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan products"})
			return
		}
		products = append(products, p)
	}

	if err = rows.Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error during row iteration"})
		return
	}

	c.JSON(http.StatusOK, products)
}
