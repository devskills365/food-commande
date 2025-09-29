package models

import (
	"time"

	"golang.org/x/crypto/bcrypt"
)

type Supplier struct {
	ID           uint      `json:"id"`
	Name         string    `json:"name"`
	URLSlug      string    `json:"url_slug"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Description  string    `json:"description"`
	Address      string    `json:"address"`
	Phone        string    `json:"phone"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
	Products     []Product `json:"products"`
}

// HashPassword generates the bcrypt hash for the password
func (s *Supplier) HashPassword(password string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	s.PasswordHash = string(hash)
	return nil
}

// CheckPassword compares a password with the stored hash
func (s *Supplier) CheckPassword(password string) error {
	return bcrypt.CompareHashAndPassword([]byte(s.PasswordHash), []byte(password))
}
