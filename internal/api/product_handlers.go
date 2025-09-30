// product_handler.go
package api

import (
	"fmt"
	"io"
	"log"
	"multi/internal/database"
	"multi/internal/models"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

func CreateProduct(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	var input struct {
		Name        string  `form:"name" binding:"required"`
		Description string  `form:"description"`
		Price       float64 `form:"price" binding:"required,gt=0"`
	}

	if err := c.ShouldBind(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Gérer l'upload de l'image
	file, header, err := c.Request.FormFile("image")
	var imageURL string
	if err != nil && err != http.ErrMissingFile {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to upload image: " + err.Error()})
		return
	} else if err == nil {
		// Valider la taille (max 5 Mo) et le type de fichier
		if header.Size > 5*1024*1024 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Image size exceeds 5MB"})
			return
		}
		ext := strings.ToLower(filepath.Ext(header.Filename))
		if ext != ".jpg" && ext != ".jpeg" && ext != ".png" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Only JPEG and PNG images are allowed"})
			return
		}

		uploadDir := "./uploads/products"
		if err := os.MkdirAll(uploadDir, os.ModePerm); err != nil {
			log.Printf("Failed to create upload directory: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create upload directory"})
			return
		}

		filename := fmt.Sprintf("%d-%s%s", time.Now().UnixNano(), header.Filename[:len(header.Filename)-len(ext)], ext)
		filePath := filepath.Join(uploadDir, filename)

		out, err := os.Create(filePath)
		if err != nil {
			log.Printf("Failed to create file %s: %v", filePath, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save image"})
			return
		}
		defer out.Close()

		if _, err = io.Copy(out, file); err != nil {
			log.Printf("Failed to save image to %s: %v", filePath, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save image"})
			return
		}

		imageURL = "/uploads/products/" + filename
		log.Printf("Image saved successfully: %s", filePath)
	}

	newProduct := models.Product{
		SupplierID:  supplierID.(uint),
		Name:        input.Name,
		Description: input.Description,
		Price:       input.Price,
		ImageURL:    imageURL,
	}

	query := `INSERT INTO products (supplier_id, name, description, price, image_url) VALUES (?, ?, ?, ?, ?)`
	result, err := database.DB.Exec(query, newProduct.SupplierID, newProduct.Name, newProduct.Description, newProduct.Price, newProduct.ImageURL)
	if err != nil {
		log.Printf("DB insert error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create product"})
		return
	}

	id, err := result.LastInsertId()
	if err != nil {
		log.Printf("Failed to get last insert ID: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create product"})
		return
	}
	newProduct.ID = uint(id)

	c.JSON(http.StatusCreated, newProduct)
}

// UpdateProduct gère la modification d'un produit existant
func UpdateProduct(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	productID := c.Param("id")
	var input struct {
		Name        string  `form:"name" binding:"required"`
		Description string  `form:"description"`
		Price       float64 `form:"price" binding:"required,gt=0"`
	}

	if err := c.ShouldBind(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Vérifier si le produit existe et appartient au fournisseur
	var existingProduct models.Product
	err := database.DB.QueryRow("SELECT supplier_id, image_url FROM products WHERE id = ?", productID).Scan(&existingProduct.SupplierID, &existingProduct.ImageURL)
	if err != nil || existingProduct.SupplierID != uint(supplierID.(uint)) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Product not found or access denied"})
		return
	}

	// Gérer l'upload de la nouvelle image
	file, header, err := c.Request.FormFile("image")
	imageURL := existingProduct.ImageURL
	if err != nil && err != http.ErrMissingFile {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to upload image: " + err.Error()})
		return
	} else if err == nil {
		if header.Size > 5*1024*1024 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Image size exceeds 5MB"})
			return
		}
		ext := strings.ToLower(filepath.Ext(header.Filename))
		if ext != ".jpg" && ext != ".jpeg" && ext != ".png" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Only JPEG and PNG images are allowed"})
			return
		}

		uploadDir := "./uploads/products"
		filename := fmt.Sprintf("%d-%s%s", time.Now().UnixNano(), header.Filename[:len(header.Filename)-len(ext)], ext)
		filePath := filepath.Join(uploadDir, filename)

		out, err := os.Create(filePath)
		if err != nil {
			log.Printf("Failed to create file %s: %v", filePath, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save image"})
			return
		}
		defer out.Close()

		if _, err = io.Copy(out, file); err != nil {
			log.Printf("Failed to save image to %s: %v", filePath, err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save image"})
			return
		}

		imageURL = "/uploads/products/" + filename
		log.Printf("New image saved: %s", filePath)

		// Supprimer l'ancienne image si elle existe
		if existingProduct.ImageURL != "" {
			oldFilePath := strings.TrimPrefix(existingProduct.ImageURL, "/uploads/products/")
			if err := os.Remove(filepath.Join(uploadDir, oldFilePath)); err != nil {
				log.Printf("Failed to delete old image %s: %v", oldFilePath, err)
			}
		}
	}

	query := `UPDATE products SET name = ?, description = ?, price = ?, image_url = ? WHERE id = ?`
	_, err = database.DB.Exec(query, input.Name, input.Description, input.Price, imageURL, productID)
	if err != nil {
		log.Printf("DB update error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update product"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Product updated successfully", "image_url": imageURL})
}

// DeleteProduct gère la suppression d'un produit
func DeleteProduct(c *gin.Context) {
	supplierID, exists := c.Get("supplierID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Supplier ID not found in context"})
		return
	}

	productID := c.Param("id")

	// Vérifier si le produit existe et appartient au fournisseur
	var existingProduct models.Product
	err := database.DB.QueryRow("SELECT supplier_id, image_url FROM products WHERE id = ?", productID).Scan(&existingProduct.SupplierID, &existingProduct.ImageURL)
	if err != nil || existingProduct.SupplierID != uint(supplierID.(uint)) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Product not found or access denied"})
		return
	}

	// Supprimer l'image du dossier si elle existe
	if existingProduct.ImageURL != "" {
		uploadDir := "./uploads/products"
		filePath := strings.TrimPrefix(existingProduct.ImageURL, "/uploads/products/")
		if err := os.Remove(filepath.Join(uploadDir, filePath)); err != nil {
			log.Printf("Failed to delete image %s: %v", filePath, err)
		}
	}

	// Supprimer le produit
	_, err = database.DB.Exec("DELETE FROM products WHERE id = ?", productID)
	if err != nil {
		log.Printf("DB delete error: %v", err)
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
