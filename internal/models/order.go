package models

import "time"

type Order struct {
	ID              uint        `json:"id"`
	SupplierID      uint        `json:"supplier_id"`
	CustomerName    string      `json:"customer_name"`
	CustomerPhone   string      `json:"customer_phone"`
	DeliveryAddress string      `json:"delivery_address"`
	Status          string      `json:"status"`
	CreatedAt       time.Time   `json:"created_at"`
	Items           []OrderItem `json:"items"` // Tableau pour les articles de la commande
}
