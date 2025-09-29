package models

// Product représente la structure de données d'un produit (plat/menu)
type Product struct {
	ID          uint    `json:"id"`
	SupplierID  uint    `json:"supplier_id"`
	Name        string  `json:"name"`
	Description string  `json:"description"`
	Price       float64 `json:"price"`
	ImageURL    string  `json:"image_url"`
}
