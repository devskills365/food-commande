// internal/models/order.go

package models

import (
	"time"
)

type Order struct {
	ID              uint        `json:"id"`
	SupplierID      uint        `json:"supplier_id"`
	ClientID        *uint       `json:"client_id,omitempty"`
	CustomerName    string      `json:"customer_name"`
	CustomerPhone   string      `json:"customer_phone"`
	DeliveryAddress string      `json:"delivery_address"`
	Status          string      `json:"status"`
	Items           []OrderItem `json:"items"`
	Client          *Client     `json:"client,omitempty"`
	CreatedAt       time.Time   `json:"created_at"`
}
