// order_handler.go
package api

import (
	"log"
	"multi/internal/database"
	"multi/internal/models"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// order_handler.go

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
		log.Printf("Erreur de liaison JSON: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	tx, err := database.DB.Begin()
	if err != nil {
		log.Printf("Erreur de début de transaction: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to begin transaction"})
		return
	}
	defer tx.Rollback()

	// Définition des champs obligatoires manquants
	status := "pending"
	// Format SQL DATETIME/TIMESTAMP
	createdAt := time.Now().Format("2006-01-02 15:04:05")

	// 1. Insérer la commande principale dans la table `orders`
	// Changement : Ajout de 'status' et 'created_at' dans la requête INSERT
	result, err := tx.Exec("INSERT INTO orders (supplier_id, customer_name, customer_phone, delivery_address, status, created_at) VALUES (?, ?, ?, ?, ?, ?)",
		orderDetails.SupplierID, orderDetails.CustomerName, orderDetails.CustomerPhone, orderDetails.DeliveryAddress, status, createdAt)
	if err != nil {
		// 🚨 LOG CRITIQUE : Affiche l'erreur SQL complète pour le diagnostic
		log.Printf("Erreur d'insertion SQL (orders table): %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order (Database error)"})
		return
	}

	orderID, err := result.LastInsertId()
	if err != nil {
		log.Printf("Erreur lors de la récupération de l'ID d'insertion: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to finalize order ID"})
		return
	}

	// 2. Insérer chaque article dans la table `order_items`
	for _, item := range orderDetails.Items {
		// Récupérer le prix actuel du produit pour l'enregistrement
		var productPrice float64
		err := tx.QueryRow("SELECT price FROM products WHERE id = ?", item.ProductID).Scan(&productPrice)
		if err != nil {
			// 🚨 LOG CRITIQUE : Affiche l'erreur si le produit n'est pas trouvé
			log.Printf("Erreur: Produit ID %d non trouvé ou erreur de prix: %v", item.ProductID, err)
			// Note: Nous retournons un 404 car l'objet de la commande est invalide
			c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
			return
		}

		_, err = tx.Exec("INSERT INTO order_items (order_id, product_id, quantity, price_at_order) VALUES (?, ?, ?, ?)",
			orderID, item.ProductID, item.Quantity, productPrice)
		if err != nil {
			// 🚨 LOG CRITIQUE : Affiche l'erreur d'insertion des articles
			log.Printf("Erreur d'insertion SQL (order_items table): %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order item"})
			return
		}
	}

	// 3. Valider la transaction
	if err := tx.Commit(); err != nil {
		log.Printf("Erreur lors de la validation de la transaction: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to commit transaction"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Order created successfully!", "order_id": orderID})
}

// GetSupplierOrders récupère toutes les commandes pour le fournisseur authentifié
func GetSupplierOrders(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	var orders []models.Order
	rows, err := database.DB.Query("SELECT id, customer_name, customer_phone, delivery_address, status, created_at FROM orders WHERE supplier_id = ? ORDER BY created_at DESC", supplierID)
	if err != nil {
		log.Printf("Error fetching orders for supplier %d: %v", supplierID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch orders"})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var order models.Order
		var createdAtStr string // Scanner created_at comme une chaîne
		if err := rows.Scan(&order.ID, &order.CustomerName, &order.CustomerPhone, &order.DeliveryAddress, &order.Status, &createdAtStr); err != nil {
			log.Printf("Error scanning order row: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process orders"})
			return
		}

		// Convertir la chaîne en time.Time
		parsedTime, err := time.Parse("2006-01-02 15:04:05", createdAtStr)
		if err != nil {
			log.Printf("Error parsing created_at '%s': %v", createdAtStr, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid date format in database"})
			return
		}
		order.CreatedAt = parsedTime

		// Récupérer les articles de la commande
		itemRows, err := database.DB.Query("SELECT product_id, quantity, price_at_order FROM order_items WHERE order_id = ?", order.ID)
		if err != nil {
			log.Printf("Error fetching order items for order %d: %v", order.ID, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch order items"})
			return
		}
		defer itemRows.Close()

		for itemRows.Next() {
			var item models.OrderItem
			if err := itemRows.Scan(&item.ProductID, &item.Quantity, &item.PriceAtOrder); err != nil {
				log.Printf("Error scanning order item row: %v", err)
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process order items"})
				return
			}
			order.Items = append(order.Items, item)
		}
		orders = append(orders, order)
	}

	c.JSON(http.StatusOK, orders)
}

// UpdateOrderStatus met à jour le statut d'une commande spécifique
// ... (le reste du fichier) ...

// UpdateOrderStatus met à jour le statut d'une commande spécifique
func UpdateOrderStatus(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	orderID := c.Param("id")
	var updateData struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&updateData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 🚨 AJOUTEZ UNE VALIDATION DU STATUT ICI (TRÈS IMPORTANT !)
	validStatuses := map[string]bool{
		"pending":  true,
		"en cours": true,
		"prete":    true,
		"validée":  true,
		"annulée":  true,
	}
	if _, ok := validStatuses[updateData.Status]; !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Statut de commande invalide"})
		return
	}

	// Vérifie si la commande existe et appartient au fournisseur authentifié
	var existingSupplierID uint
	err := database.DB.QueryRow("SELECT supplier_id FROM orders WHERE id = ?", orderID).Scan(&existingSupplierID)

	// Vérification de l'existence de la commande (err != nil est un StatusNotFound)
	if err != nil {
		log.Printf("Order %s not found: %v", orderID, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found or access denied"})
		return
	}

	// Vérification que l'ID du fournisseur correspond bien au fournisseur connecté
	// (Note: supplierID est une interface{} que nous devons convertir en uint pour la comparaison)
	if existingSupplierID != supplierID.(uint) {
		log.Printf("Access denied: Supplier %v tried to modify order %s belonging to supplier %d", supplierID, orderID, existingSupplierID)
		c.JSON(http.StatusForbidden, gin.H{"error": "Access denied"})
		return
	}

	// Met à jour le statut
	_, err = database.DB.Exec("UPDATE orders SET status = ? WHERE id = ?", updateData.Status, orderID)
	if err != nil {
		// 🚨 MISE À JOUR CRITIQUE : Affiche l'erreur SQL complète dans les logs du serveur
		log.Printf("SQL Error on updating order status %s: %v", orderID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update order status (Database Error)"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Order status updated successfully"})
}
