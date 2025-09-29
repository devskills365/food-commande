package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/go-sql-driver/mysql"
)

// DB est l'objet de connexion à la base de données
var DB *sql.DB

// InitDB initialise la connexion à la base de données MySQL
func InitDB() {
	dbUser := os.Getenv("DB_USER")
	dbPass := os.Getenv("DB_PASS")
	dbHost := os.Getenv("DB_HOST")
	dbPort := os.Getenv("DB_PORT")
	dbName := os.Getenv("DB_NAME")

	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s", dbUser, dbPass, dbHost, dbPort, dbName)

	var err error
	DB, err = sql.Open("mysql", dsn)
	if err != nil {
		log.Fatalf("could not connect to the database: %v", err)
	}

	if err = DB.Ping(); err != nil {
		log.Fatalf("database ping failed: %v", err)
	}

	log.Println("Successfully connected to the database!")
}
