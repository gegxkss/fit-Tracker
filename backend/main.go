package main

import (
	"database/sql"
	"log"
	"net/http"
)

var dbConn *sql.DB

func main() {
	var err error
	dbConn, err = connectDB()
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	defer dbConn.Close()

	mux := http.NewServeMux()
	mux.HandleFunc("/api/health", healthHandler)
	mux.HandleFunc("/api/auth/register", registerHandler)
	mux.HandleFunc("/api/auth/login", loginHandler)
	mux.HandleFunc("/api/users/me", userMeHandler)
	mux.HandleFunc("/api/goals", goalsHandler)
	mux.HandleFunc("/api/body-measurements", bodyMeasurementsHandler)
	mux.HandleFunc("/api/exercises", exercisesHandler)
	mux.HandleFunc("/api/exercises/", exerciseHandler)
	mux.HandleFunc("/api/workout-templates", workoutTemplatesHandler)
	mux.HandleFunc("/api/workout-templates/", workoutTemplateHandler)
	mux.HandleFunc("/api/workout-sessions", workoutSessionsHandler)
	mux.HandleFunc("/api/workout-sessions/", workoutSessionHandler)
	mux.HandleFunc("/api/admin/", adminRouter)
	mux.HandleFunc("/api/admin", adminRouter)

	log.Println("backend listening on :8080")
	if err := http.ListenAndServe(":8080", allowCORS(mux)); err != nil {
		log.Fatalf("server error: %v", err)
	}
}

func allowCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Allow dev frontends on localhost regardless of port to avoid CORS issues
		// in development where Vite may pick a different port (5173, 5174, etc.).
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-User-Id")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
