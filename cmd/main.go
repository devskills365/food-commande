package main

import (
	"log"
	"multi/internal/api"
	"multi/internal/database"
	"net/http"
	"os"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// ... (Logique de chargement d'environnement et de base de données inchangée) ...
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found, using system environment variables.")
	}

	database.InitDB()
	router := gin.Default()

	// ... (Middleware CORS inchangé) ...
	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "Accept", "X-Requested-With"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	router.OPTIONS("/*path", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	// ... (Routes de base et gestion des fichiers statiques inchangées) ...
	router.GET("/", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "Bienvenue sur l'API de commande de repas!",
		})
	})

	router.GET("/health", func(c *gin.Context) {
		if err := database.DB.Ping(); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"status": "database down"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "database up"})
	})

	uploadDir := "./uploads/products"
	if err := os.MkdirAll(uploadDir, os.ModePerm); err != nil {
		log.Fatalf("Failed to create upload directory: %v", err)
	}
	router.Static("/uploads", "./uploads")

	// --- Routes publiques ---
	publicRoutes := router.Group("/api")
	{
		publicRoutes.POST("/suppliers", api.CreateSupplier)
		publicRoutes.POST("/suppliers/login", api.LoginSupplier)
		publicRoutes.GET("/suppliers-with-products", api.GetAllSuppliersWithProducts)
		publicRoutes.GET("/menu/:url_slug", api.GetSupplierMenu)
		publicRoutes.POST("/orders", api.CreateOrder)
	}

	// --- Routes privées protégées par JWT ---
	privateRoutes := router.Group("/api")
	privateRoutes.Use(api.AuthMiddleware())
	{
		// Profil fournisseur
		privateRoutes.GET("/suppliers/me", api.GetSupplierProfile)

		// Produits
		privateRoutes.POST("/products", api.CreateProduct)
		privateRoutes.PUT("/products/:id", api.UpdateProduct)
		privateRoutes.DELETE("/products/:id", api.DeleteProduct)
		privateRoutes.GET("/products", api.GetSupplierProducts)

		// Commandes
		privateRoutes.GET("/orders", api.GetSupplierOrders)
		// 💡 MISE À JOUR CRITIQUE : Suppression de '/status' pour correspondre à l'appel PUT /api/orders/:id
		privateRoutes.PUT("/orders/:id", api.UpdateOrderStatus)
	}

	// Lancer le serveur
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}
	log.Printf("Server starting on port %s...", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}
