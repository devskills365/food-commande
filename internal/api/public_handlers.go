package api

import (
	"multi/internal/database"
	"multi/internal/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// GetSupplierMenu gère la récupération d'un fournisseur et de son menu via son URL personnalisée.
func GetSupplierMenu(c *gin.Context) {
	urlSlug := c.Param("url_slug")

	// 1. Récupérer les informations du fournisseur
	var supplier models.Supplier
	querySupplier := "SELECT id, name, url_slug, email FROM suppliers WHERE url_slug = ?"
	err := database.DB.QueryRow(querySupplier, urlSlug).Scan(&supplier.ID, &supplier.Name, &supplier.URLSlug, &supplier.Email)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Supplier not found"})
		return
	}

	// 2. Récupérer tous les produits de ce fournisseur
	rows, err := database.DB.Query("SELECT id, supplier_id, name, description, price, image_url FROM products WHERE supplier_id = ?", supplier.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch products"})
		return
	}
	defer rows.Close()

	var products []models.Product
	for rows.Next() {
		var product models.Product
		if err := rows.Scan(&product.ID, &product.SupplierID, &product.Name, &product.Description, &product.Price, &product.ImageURL); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan products"})
			return
		}
		products = append(products, product)
	}

	// 3. Assembler les données et renvoyer la réponse
	c.JSON(http.StatusOK, gin.H{
		"supplier": supplier,
		"menu":     products,
	})
}
