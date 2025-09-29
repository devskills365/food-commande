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

// CreateOrder gère le processus de commande
func CreateOrder(c *gin.Context) {
	var orderDetails struct {
		SupplierID      uint   `json:"supplier_id"`
		CustomerName    string `json:"customer_name"`
		CustomerPhone   string `json:"customer_phone"`
		DeliveryAddress string `json:"delivery_address"`
		Items           []struct {
			ProductID uint `json:"product_id"`
			Quantity  int  `json:"quantity"`
		} `json:"items"`
	}

	if err := c.ShouldBindJSON(&orderDetails); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tx, err := database.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to begin transaction"})
		return
	}
	defer tx.Rollback() // Le rollback sera exécuté en cas d'erreur

	// 1. Insérer la commande principale dans la table `orders`
	result, err := tx.Exec("INSERT INTO orders (supplier_id, customer_name, customer_phone, delivery_address) VALUES (?, ?, ?, ?)",
		orderDetails.SupplierID, orderDetails.CustomerName, orderDetails.CustomerPhone, orderDetails.DeliveryAddress)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order"})
		return
	}
	orderID, _ := result.LastInsertId()

	// 2. Insérer chaque article dans la table `order_items`
	for _, item := range orderDetails.Items {
		// Récupérer le prix actuel du produit pour l'enregistrement
		var productPrice float64
		err := tx.QueryRow("SELECT price FROM products WHERE id = ?", item.ProductID).Scan(&productPrice)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
			return
		}

		_, err = tx.Exec("INSERT INTO order_items (order_id, product_id, quantity, price_at_order) VALUES (?, ?, ?, ?)",
			orderID, item.ProductID, item.Quantity, productPrice)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order item"})
			return
		}
	}

	// 3. Valider la transaction
	if err := tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Order created successfully!", "order_id": orderID})
}
