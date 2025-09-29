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
	CreatedAt    time.Time `json:"created_at"`
}

// HashPassword génère le hash bcrypt pour le mot de passe
func (s *Supplier) HashPassword(password string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	s.PasswordHash = string(hash)
	return nil
}

// CheckPassword compare un mot de passe avec le hash stocké
func (s *Supplier) CheckPassword(password string) error {
	return bcrypt.CompareHashAndPassword([]byte(s.PasswordHash), []byte(password))
}
