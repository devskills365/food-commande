package api

import (
	"log"
	"multi/internal/database"
	"multi/internal/models"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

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

	// Vérifie si la commande existe et appartient au fournisseur authentifié
	var existingOrder models.Order
	err := database.DB.QueryRow("SELECT supplier_id FROM orders WHERE id = ?", orderID).Scan(&existingOrder.SupplierID)
	if err != nil || existingOrder.SupplierID != uint(supplierID.(uint)) {
		c.JSON(http.StatusNotFound, gin.H{"error": "Order not found or access denied"})
		return
	}

	// Met à jour le statut
	_, err = database.DB.Exec("UPDATE orders SET status = ? WHERE id = ?", updateData.Status, orderID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update order status"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Order status updated successfully"})
}
