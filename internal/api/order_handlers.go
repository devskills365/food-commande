package api

import (
	"database/sql"
	"log"
	"multi/internal/database"
	"multi/internal/models"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// CreateOrder gère le processus de commande
func CreateOrder(c *gin.Context) {
	var orderDetails struct {
		SupplierID uint `json:"supplier_id" binding:"required"`
		// 💡 CORRECTION CLÉ: Utiliser *uint. Un pointeur est nil si non fourni, permettant l'insertion de NULL en SQL.
		ClientID        *uint  `json:"client_id"`
		CustomerName    string `json:"customer_name"`
		CustomerPhone   string `json:"customer_phone"`
		DeliveryAddress string `json:"delivery_address" binding:"required"`
		Items           []struct {
			ProductID uint `json:"product_id" binding:"required"`
			Quantity  int  `json:"quantity" binding:"required,min=1"`
		} `json:"items" binding:"required"`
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
	createdAt := time.Now().Format("2006-01-02 15:04:05")

	// 💡 Détermination de la valeur à insérer pour client_id (NULL ou ID)
	var clientIDValue interface{}
	if orderDetails.ClientID != nil {
		clientIDValue = *orderDetails.ClientID
	} else {
		clientIDValue = nil // Insère NULL si le champ est absent (commande anonyme)
	}

	// 1. Insérer la commande principale dans la table `orders`
	// 💡 MISE À JOUR : Utilisation de clientIDValue pour gérer l'insertion de NULL
	result, err := tx.Exec("INSERT INTO orders (supplier_id, client_id, customer_name, customer_phone, delivery_address, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
		orderDetails.SupplierID, clientIDValue, orderDetails.CustomerName, orderDetails.CustomerPhone, orderDetails.DeliveryAddress, status, createdAt)
	if err != nil {
		log.Printf("Erreur d'insertion SQL (orders table): %v", err)
		// L'erreur 1452 se produit ici. Retourne l'erreur interne au client
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create order (Database error)"})
		return
	}
	// ... (Reste de la fonction inchangé)

	orderID, err := result.LastInsertId()
	if err != nil {
		log.Printf("Erreur lors de la récupération de l'ID d'insertion: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to finalize order ID"})
		return
	}

	// 2. Insérer chaque article dans la table `order_items`
	for _, item := range orderDetails.Items {
		var productPrice float64
		err := tx.QueryRow("SELECT price FROM products WHERE id = ?", item.ProductID).Scan(&productPrice)
		if err != nil {
			log.Printf("Erreur: Produit ID %d non trouvé ou erreur de prix: %v", item.ProductID, err)
			c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
			return
		}

		_, err = tx.Exec("INSERT INTO order_items (order_id, product_id, quantity, price_at_order) VALUES (?, ?, ?, ?)",
			orderID, item.ProductID, item.Quantity, productPrice)
		if err != nil {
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

// ------------------------------------------------------------------------------------------------

func GetSupplierOrders(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	sID := supplierID.(uint) // Convertir l'interface en uint

	var orders []models.Order

	// 💡 Requête SQL modifiée pour scanner created_at directement dans une string
	// et utiliser les aliases pour la jointure
	query := `
        SELECT 
            o.id, o.client_id, o.customer_name, o.customer_phone, o.delivery_address, o.status, o.created_at,
            c.first_name, c.last_name, c.email, c.phone
        FROM orders o
        LEFT JOIN clients c ON o.client_id = c.id
        WHERE o.supplier_id = ?
        ORDER BY o.created_at DESC
    `
	rows, err := database.DB.Query(query, sID)
	if err != nil {
		log.Printf("Error fetching orders for supplier %d: %v", sID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch orders"})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var order models.Order
		var createdAtStr string

		// 💡 Utilisation de sql.Null* pour les champs client_id et client
		var nullClientID sql.NullInt64

		// Champs client potentiellement nuls si pas de client_id
		var clientFirstName, clientLastName, clientEmail, clientPhone sql.NullString

		// 💡 MISE À JOUR : Scan de nullClientID au lieu de order.ClientID
		if err := rows.Scan(
			&order.ID, &nullClientID, &order.CustomerName, &order.CustomerPhone, &order.DeliveryAddress, &order.Status, &createdAtStr,
			&clientFirstName, &clientLastName, &clientEmail, &clientPhone,
		); err != nil {
			log.Printf("Error scanning order row: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process orders"})
			return
		}

		// 💡 Assignation de l'ID client au pointeur *uint dans la structure Order
		if nullClientID.Valid {
			id := uint(nullClientID.Int64)
			order.ClientID = &id
		} else {
			order.ClientID = nil
		}

		// Traitement de CreatedAt
		parsedTime, err := time.Parse("2006-01-02 15:04:05", createdAtStr)
		if err != nil {
			log.Printf("Error parsing created_at '%s': %v", createdAtStr, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid date format in database"})
			return
		}
		order.CreatedAt = parsedTime

		// 💡 CRÉATION DE L'OBJET CLIENT
		if order.ClientID != nil && clientFirstName.Valid {
			order.Client = &models.Client{
				// La conversion *uint -> uint est implicite ici
				ID:        *order.ClientID,
				FirstName: clientFirstName.String,
				LastName:  clientLastName.String,
				Email:     clientEmail.String,
				Phone:     clientPhone.String,
			}
		}

		// Récupérer les articles de la commande (logique inchangée)
		itemRows, err := database.DB.Query("SELECT product_id, quantity, price_at_order FROM order_items WHERE order_id = ?", order.ID)
		if err != nil {
			log.Printf("Error fetching order items for order %d: %v", order.ID, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch order items"})
			return
		}

		var items []models.OrderItem
		for itemRows.Next() {
			var item models.OrderItem
			if err := itemRows.Scan(&item.ProductID, &item.Quantity, &item.PriceAtOrder); err != nil {
				log.Printf("Error scanning order item row: %v", err)
				itemRows.Close() // Fermer avant de retourner
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process order items"})
				return
			}
			items = append(items, item)
		}
		itemRows.Close() // Fermer après la boucle

		order.Items = items
		orders = append(orders, order)
	}

	if err = rows.Err(); err != nil {
		log.Printf("Error during rows iteration: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to process orders"})
		return
	}

	c.JSON(http.StatusOK, orders)
}

// UpdateOrderStatus reste inchangée
func UpdateOrderStatus(c *gin.Context) {
	// ...
}
