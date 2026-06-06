package main

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
)

type User struct {
	ID        int      `json:"id"`
	Email     string   `json:"email"`
	Username  string   `json:"username"`
	Role      string   `json:"role"`
	BirthDate *string  `json:"birthDate,omitempty"`
	HeightCm  *float64 `json:"heightCm,omitempty"`
	Gender    *string  `json:"gender,omitempty"`
	CreatedAt string   `json:"createdAt,omitempty"`
}

type Goal struct {
	ID                   int      `json:"id"`
	UserID               int      `json:"userId"`
	GoalType             string   `json:"goalType"`
	TargetWeightKg       *float64 `json:"targetWeightKg,omitempty"`
	TargetCaloriesPerDay *int     `json:"targetCaloriesPerDay,omitempty"`
	TargetDate           *string  `json:"targetDate,omitempty"`
	IsActive             bool     `json:"isActive"`
	CreatedAt            string   `json:"createdAt,omitempty"`
}

type BodyMeasurement struct {
	ID       int      `json:"id"`
	UserID   int      `json:"userId"`
	LogDate  string   `json:"logDate"`
	WeightKg float64  `json:"weightKg"`
	ChestCm  *float64 `json:"chestCm,omitempty"`
	WaistCm  *float64 `json:"waistCm,omitempty"`
	HipsCm   *float64 `json:"hipsCm,omitempty"`
	Notes    string   `json:"notes,omitempty"`
}

type Exercise struct {
	ID           int      `json:"id"`
	Name         string   `json:"name"`
	Description  string   `json:"description,omitempty"`
	Photo        string   `json:"photo,omitempty"`
	IsBodyweight bool     `json:"isBodyweight"`
	MuscleGroups []string `json:"muscleGroups"`
}

type TemplateExercise struct {
	ID           int    `json:"id,omitempty"`
	ExerciseID   int    `json:"exerciseId"`
	ExerciseName string `json:"exerciseName,omitempty"`
	SetsPlanned  int    `json:"setsPlanned"`
	RepsPlanned  int    `json:"repsPlanned"`
	RestSec      int    `json:"restSec"`
	OrderIndex   int    `json:"orderIndex"`
}

type WorkoutTemplate struct {
	ID          int                `json:"id,omitempty"`
	UserID      int                `json:"userId"`
	Name        string             `json:"name"`
	Description *string            `json:"description,omitempty"`
	Sets        []TemplateExercise `json:"sets"`
	IsOfficial  bool               `json:"isOfficial,omitempty"`
	AuthorName  string             `json:"authorName,omitempty"`
	IsReadonly  bool               `json:"isReadonly,omitempty"`
}

type WorkoutSet struct {
	ID           int      `json:"id,omitempty"`
	WorkoutLogID int      `json:"workoutLogId,omitempty"`
	ExerciseID   int      `json:"exerciseId"`
	SetNumber    int      `json:"setNumber"`
	WeightKg     *float64 `json:"weightKg,omitempty"`
	RepsDone     *int     `json:"repsDone,omitempty"`
	IsCompleted  bool     `json:"isCompleted"`
}

type WorkoutSession struct {
	ID           int          `json:"id,omitempty"`
	UserID       int          `json:"userId"`
	TemplateID   *int         `json:"templateId,omitempty"`
	TemplateName string       `json:"templateName"`
	StartedAt    string       `json:"startedAt"`
	DurationMin  *int         `json:"durationMin,omitempty"`
	Mood         *int         `json:"mood,omitempty"`
	CompletedAt  *string      `json:"completedAt,omitempty"`
	Notes        *string      `json:"notes,omitempty"`
	Sets         []WorkoutSet `json:"sets,omitempty"`
}

type apiError struct {
	Error string `json:"error"`
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if data == nil {
		w.Write([]byte("null"))
		return
	}
	_ = json.NewEncoder(w).Encode(data)
}

func readJSON(r *http.Request, target any) error {
	body, err := io.ReadAll(r.Body)
	if err != nil {
		return err
	}
	defer r.Body.Close()
	if len(body) == 0 {
		return errors.New("missing request body")
	}
	return json.Unmarshal(body, target)
}

func parseUserID(r *http.Request) (int, error) {
	userID := r.Header.Get("X-User-Id")
	if userID == "" {
		return 0, errors.New("missing X-User-Id header")
	}
	id64, err := strconv.ParseInt(userID, 10, 64)
	if err != nil || id64 <= 0 || id64 > math.MaxInt32 {
		return 0, errors.New("invalid X-User-Id header")
	}
	return int(id64), nil
}

func fetchUserRole(userID int) (string, error) {
	var role string
	var deletedAt sql.NullTime
	err := dbConn.QueryRow(
		"SELECT role, deleted_at FROM users WHERE id = $1",
		userID,
	).Scan(&role, &deletedAt)
	if err != nil {
		return "", err
	}
	if deletedAt.Valid {
		return "", errors.New("user account is deactivated")
	}
	if role == "" {
		role = "user"
	}
	return role, nil
}

func requireAdmin(r *http.Request) (int, error) {
	userID, err := parseUserID(r)
	if err != nil {
		return 0, err
	}
	role, err := fetchUserRole(userID)
	if err != nil {
		return 0, err
	}
	if role != "admin" {
		return 0, errors.New("admin access required")
	}
	return userID, nil
}

func hashPassword(password string) (string, error) {
	saltBytes := make([]byte, 12)
	if _, err := rand.Read(saltBytes); err != nil {
		return "", err
	}
	salt := hex.EncodeToString(saltBytes)
	hash := sha256.Sum256([]byte(salt + password))
	return fmt.Sprintf("%s:%s", salt, hex.EncodeToString(hash[:])), nil
}

func verifyPassword(stored, password string) bool {
	parts := strings.SplitN(stored, ":", 2)
	if len(parts) != 2 {
		return false
	}
	salt, hashed := parts[0], parts[1]
	candidate := sha256.Sum256([]byte(salt + password))
	return hex.EncodeToString(candidate[:]) == hashed
}

func healthHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func registerHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}

	var req struct {
		Email    string `json:"email"`
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if err := readJSON(r, &req); err != nil {
		writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
		return
	}

	if req.Email == "" || req.Username == "" || req.Password == "" {
		writeJSON(w, http.StatusBadRequest, apiError{Error: "email, username and password are required"})
		return
	}

	var exists int
	err := dbConn.QueryRow("SELECT COUNT(1) FROM users WHERE email = $1", req.Email).Scan(&exists)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}
	if exists > 0 {
		writeJSON(w, http.StatusBadRequest, apiError{Error: "user with this email already exists"})
		return
	}

	hash, err := hashPassword(req.Password)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}

	var birthDate sql.NullString
	var gender sql.NullString
	var user User
	err = dbConn.QueryRow(
		"INSERT INTO users (email, username, password_hash, role, created_at) VALUES ($1, $2, $3, 'user', NOW()) RETURNING id, email, username, role, birth_date, height_cm, gender, created_at",
		req.Email, req.Username, hash,
	).Scan(&user.ID, &user.Email, &user.Username, &user.Role, &birthDate, &user.HeightCm, &gender, &user.CreatedAt)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}
	user.BirthDate = nullStringToPtr(birthDate)
	user.Gender = nullStringToPtr(gender)

	writeJSON(w, http.StatusCreated, user)
}

func loginHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}

	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := readJSON(r, &req); err != nil {
		writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
		return
	}

	var storedHash string
	var birthDate sql.NullString
	var gender sql.NullString
	var user User
	err := dbConn.QueryRow(
		"SELECT id, email, username, password_hash, role, birth_date, height_cm, gender, created_at FROM users WHERE email = $1 AND deleted_at IS NULL",
		req.Email,
	).Scan(&user.ID, &user.Email, &user.Username, &storedHash, &user.Role, &birthDate, &user.HeightCm, &gender, &user.CreatedAt)
	if err != nil {
		if err == sql.ErrNoRows {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: "invalid email or password"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}

	if !verifyPassword(storedHash, req.Password) {
		writeJSON(w, http.StatusUnauthorized, apiError{Error: "invalid email or password"})
		return
	}
	user.BirthDate = nullStringToPtr(birthDate)
	user.Gender = nullStringToPtr(gender)

	writeJSON(w, http.StatusOK, user)
}

func userMeHandler(w http.ResponseWriter, r *http.Request) {
	userID, err := parseUserID(r)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
		return
	}

	switch r.Method {
	case http.MethodGet:
		user, err := fetchUserByID(userID)
		if err != nil {
			if err == sql.ErrNoRows {
				writeJSON(w, http.StatusNotFound, apiError{Error: "user not found"})
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, user)
	case http.MethodPut:
		var req struct {
			BirthDate string   `json:"birthDate,omitempty"`
			HeightCm  *float64 `json:"heightCm,omitempty"`
			Gender    string   `json:"gender,omitempty"`
		}
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		user, err := updateUserProfile(userID, req.BirthDate, req.HeightCm, req.Gender)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, user)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func goalsHandler(w http.ResponseWriter, r *http.Request) {
	userID, err := parseUserID(r)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
		return
	}

	switch r.Method {
	case http.MethodGet:
		goal, err := fetchGoalByUserID(userID)
		if err != nil {
			if err == sql.ErrNoRows {
				writeJSON(w, http.StatusOK, nil)
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, goal)
	case http.MethodPut:
		var req struct {
			GoalType             string   `json:"goalType"`
			TargetWeightKg       *float64 `json:"targetWeightKg,omitempty"`
			TargetCaloriesPerDay *int     `json:"targetCaloriesPerDay,omitempty"`
			TargetDate           string   `json:"targetDate,omitempty"`
		}
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		if req.GoalType == "" {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "goalType is required"})
			return
		}
		switch req.GoalType {
		case "weight_loss", "muscle_gain", "strength":
		default:
			writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid goalType"})
			return
		}
		if req.TargetWeightKg != nil && (*req.TargetWeightKg <= 0 || *req.TargetWeightKg > 500) {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "targetWeightKg must be between 1 and 500"})
			return
		}
		if req.TargetCaloriesPerDay != nil && (*req.TargetCaloriesPerDay <= 0 || *req.TargetCaloriesPerDay > 10000) {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "targetCaloriesPerDay must be between 1 and 10000"})
			return
		}
		if req.TargetDate != "" {
			if _, err := time.Parse("2006-01-02", req.TargetDate); err != nil {
				writeJSON(w, http.StatusBadRequest, apiError{Error: "targetDate must be a valid date"})
				return
			}
		}
		goal, err := upsertGoal(userID, req.GoalType, req.TargetWeightKg, req.TargetCaloriesPerDay, req.TargetDate)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, goal)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func bodyMeasurementsHandler(w http.ResponseWriter, r *http.Request) {
	userID, err := parseUserID(r)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
		return
	}

	switch r.Method {
	case http.MethodGet:
		measurements, err := fetchBodyMeasurements(userID)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, measurements)
	case http.MethodPost:
		var req struct {
			LogDate  string   `json:"logDate"`
			WeightKg float64  `json:"weightKg"`
			ChestCm  *float64 `json:"chestCm,omitempty"`
			WaistCm  *float64 `json:"waistCm,omitempty"`
			HipsCm   *float64 `json:"hipsCm,omitempty"`
			Notes    string   `json:"notes,omitempty"`
		}
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		if req.LogDate == "" {
			req.LogDate = time.Now().Format("2006-01-02")
		}
		measurement, err := insertBodyMeasurement(userID, req.LogDate, req.WeightKg, req.ChestCm, req.WaistCm, req.HipsCm, req.Notes)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, measurement)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func exercisesHandler(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		exercises, err := fetchExercises()
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, exercises)
	case http.MethodPost:
		if _, err := parseUserID(r); err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		var req struct {
			Name         string   `json:"name"`
			Description  string   `json:"description,omitempty"`
			IsBodyweight bool     `json:"isBodyweight"`
			MuscleGroups []string `json:"muscleGroups"`
		}
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		req.Name = strings.TrimSpace(req.Name)
		if req.Name == "" {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "exercise name is required"})
			return
		}
		if len(req.MuscleGroups) == 0 {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "at least one muscle group is required"})
			return
		}
		created, err := insertExercise(req.Name, req.Description, req.IsBodyweight, req.MuscleGroups)
		if err != nil {
			if strings.Contains(err.Error(), "unique") || strings.Contains(err.Error(), "duplicate") {
				writeJSON(w, http.StatusConflict, apiError{Error: "exercise with this name already exists"})
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, created)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func exerciseHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	idStr := strings.TrimPrefix(r.URL.Path, "/api/exercises/")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid exercise id"})
		return
	}
	ex, err := fetchExerciseByID(id)
	if err != nil {
		if err == sql.ErrNoRows {
			writeJSON(w, http.StatusNotFound, apiError{Error: "exercise not found"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, ex)
}

func workoutTemplatesHandler(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		userID, err := parseUserID(r)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		templates, err := fetchWorkoutTemplatesForUser(userID)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, templates)
	case http.MethodPost:
		userID, err := parseUserID(r)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		var req WorkoutTemplate
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		if req.Name == "" {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "template name is required"})
			return
		}
		req.UserID = userID
		created, err := insertWorkoutTemplate(req)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, created)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func workoutTemplateHandler(w http.ResponseWriter, r *http.Request) {
	idStr := strings.TrimPrefix(r.URL.Path, "/api/workout-templates/")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid template id"})
		return
	}

	switch r.Method {
	case http.MethodGet:
		template, err := fetchWorkoutTemplateByID(id)
		if err != nil {
			if err == sql.ErrNoRows {
				writeJSON(w, http.StatusNotFound, apiError{Error: "template not found"})
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, template)
	case http.MethodPut:
		userID, err := parseUserID(r)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		existing, err := fetchWorkoutTemplateByID(id)
		if err != nil {
			if err == sql.ErrNoRows {
				writeJSON(w, http.StatusNotFound, apiError{Error: "template not found"})
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		if existing.IsOfficial || existing.UserID != userID {
			writeJSON(w, http.StatusForbidden, apiError{Error: "cannot edit official or foreign templates"})
			return
		}
		var req WorkoutTemplate
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		req.ID = id
		req.UserID = userID
		req.IsOfficial = false
		updated, err := updateWorkoutTemplate(req)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, updated)
	case http.MethodDelete:
		userID, err := parseUserID(r)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		existing, err := fetchWorkoutTemplateByID(id)
		if err != nil {
			if err == sql.ErrNoRows {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		if existing.IsOfficial || existing.UserID != userID {
			writeJSON(w, http.StatusForbidden, apiError{Error: "cannot delete official or foreign templates"})
			return
		}
		if err := softDeleteWorkoutTemplate(id, userID); err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		w.WriteHeader(http.StatusNoContent)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func workoutSessionsHandler(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		userID, err := parseUserID(r)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		sessions, err := fetchWorkoutSessions(userID)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, sessions)
	case http.MethodPost:
		userID, err := parseUserID(r)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
			return
		}
		var req WorkoutSession
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		req.UserID = userID
		if req.TemplateName == "" {
			req.TemplateName = "Свободная тренировка"
		}
		req.StartedAt = time.Now().UTC().Format(time.RFC3339)
		created, err := insertWorkoutSession(req)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, created)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func workoutSessionHandler(w http.ResponseWriter, r *http.Request) {
	idStr := strings.TrimPrefix(r.URL.Path, "/api/workout-sessions/")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid session id"})
		return
	}
	userID, err := parseUserID(r)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, apiError{Error: err.Error()})
		return
	}

	switch r.Method {
	case http.MethodGet:
		session, err := fetchWorkoutSessionByID(id, userID)
		if err != nil {
			if err == sql.ErrNoRows {
				writeJSON(w, http.StatusNotFound, apiError{Error: "session not found"})
				return
			}
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, session)
	case http.MethodPut:
		var req WorkoutSession
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		req.ID = id
		req.UserID = userID
		updated, err := updateWorkoutSession(req)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, updated)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func fetchUserByID(userID int) (User, error) {
	var user User
	var birthDate sql.NullString
	var gender sql.NullString
	err := dbConn.QueryRow(
		"SELECT id, email, username, role, birth_date, height_cm, gender, created_at FROM users WHERE id = $1 AND deleted_at IS NULL",
		userID,
	).Scan(&user.ID, &user.Email, &user.Username, &user.Role, &birthDate, &user.HeightCm, &gender, &user.CreatedAt)
	if err != nil {
		return User{}, err
	}
	user.BirthDate = nullStringToPtr(birthDate)
	user.Gender = nullStringToPtr(gender)
	return user, nil
}

func updateUserProfile(userID int, birthDate string, heightCm *float64, gender string) (User, error) {
	_, err := dbConn.Exec(
		"UPDATE users SET birth_date = $1, height_cm = $2, gender = $3 WHERE id = $4",
		nullString(birthDate), heightCm, nullString(gender), userID,
	)
	if err != nil {
		return User{}, err
	}
	return fetchUserByID(userID)
}

func fetchGoalByUserID(userID int) (Goal, error) {
	var goal Goal
	var targetDate sql.NullString
	err := dbConn.QueryRow(
		"SELECT id, user_id, goal_type, target_weight_kg, target_calories_per_day, target_date, is_active, created_at FROM goals WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
		userID,
	).Scan(&goal.ID, &goal.UserID, &goal.GoalType, &goal.TargetWeightKg, &goal.TargetCaloriesPerDay, &targetDate, &goal.IsActive, &goal.CreatedAt)
	if err != nil {
		return Goal{}, err
	}
	goal.TargetDate = nullStringToPtr(targetDate)
	return goal, nil
}

func upsertGoal(userID int, goalType string, targetWeightKg *float64, targetCaloriesPerDay *int, targetDate string) (Goal, error) {
	existing, err := fetchGoalByUserID(userID)
	if err != nil && err != sql.ErrNoRows {
		return Goal{}, err
	}
	if err == sql.ErrNoRows {
		var goal Goal
		err = dbConn.QueryRow(
			"INSERT INTO goals (user_id, goal_type, target_weight_kg, target_calories_per_day, target_date, is_active, created_at) VALUES ($1, $2, $3, $4, $5, TRUE, NOW()) RETURNING id, user_id, goal_type, target_weight_kg, target_calories_per_day, target_date, is_active, created_at",
			userID, goalType, targetWeightKg, targetCaloriesPerDay, nullString(targetDate),
		).Scan(&goal.ID, &goal.UserID, &goal.GoalType, &goal.TargetWeightKg, &goal.TargetCaloriesPerDay, &goal.TargetDate, &goal.IsActive, &goal.CreatedAt)
		return goal, err
	}

	_, err = dbConn.Exec(
		"UPDATE goals SET goal_type = $1, target_weight_kg = $2, target_calories_per_day = $3, target_date = $4 WHERE id = $5",
		goalType, targetWeightKg, targetCaloriesPerDay, nullString(targetDate), existing.ID,
	)
	if err != nil {
		return Goal{}, err
	}
	return fetchGoalByUserID(userID)
}

func fetchBodyMeasurements(userID int) ([]BodyMeasurement, error) {
	rows, err := dbConn.Query(
		"SELECT id, user_id, log_date, weight_kg, chest_cm, waist_cm, hips_cm, notes FROM body_measurements WHERE user_id = $1 ORDER BY log_date ASC",
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var measurements []BodyMeasurement
	for rows.Next() {
		var m BodyMeasurement
		var notes sql.NullString
		err := rows.Scan(&m.ID, &m.UserID, &m.LogDate, &m.WeightKg, &m.ChestCm, &m.WaistCm, &m.HipsCm, &notes)
		if err != nil {
			return nil, err
		}
		if notes.Valid {
			m.Notes = notes.String
		}
		measurements = append(measurements, m)
	}
	return measurements, nil
}

func insertBodyMeasurement(userID int, logDate string, weightKg float64, chestCm, waistCm, hipsCm *float64, notes string) (BodyMeasurement, error) {
	var measurement BodyMeasurement
	var notesOut sql.NullString
	err := dbConn.QueryRow(
		"INSERT INTO body_measurements (user_id, log_date, weight_kg, chest_cm, waist_cm, hips_cm, notes) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, user_id, log_date, weight_kg, chest_cm, waist_cm, hips_cm, notes",
		userID, logDate, weightKg, chestCm, waistCm, hipsCm, nullString(notes),
	).Scan(&measurement.ID, &measurement.UserID, &measurement.LogDate, &measurement.WeightKg, &measurement.ChestCm, &measurement.WaistCm, &measurement.HipsCm, &notesOut)
	if notesOut.Valid {
		measurement.Notes = notesOut.String
	}
	return measurement, err
}

func insertExercise(name, description string, isBodyweight bool, muscleGroups []string) (Exercise, error) {
	tx, err := dbConn.Begin()
	if err != nil {
		return Exercise{}, err
	}
	defer tx.Rollback()

	var exerciseID int
	err = tx.QueryRow(
		"INSERT INTO exercises (name, description, photo, is_bodyweight) VALUES ($1, $2, '', $3) RETURNING id",
		name, nullString(description), isBodyweight,
	).Scan(&exerciseID)
	if err != nil {
		return Exercise{}, err
	}

	for _, groupName := range muscleGroups {
		groupName = strings.TrimSpace(groupName)
		if groupName == "" {
			continue
		}
		var groupID int
		err = tx.QueryRow(
			"INSERT INTO muscle_groups (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
			groupName,
		).Scan(&groupID)
		if err != nil {
			return Exercise{}, err
		}
		_, err = tx.Exec(
			"INSERT INTO exercise_muscle_group (exercise_id, muscle_group_id, is_primary) VALUES ($1, $2, TRUE)",
			exerciseID, groupID,
		)
		if err != nil {
			return Exercise{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return Exercise{}, err
	}
	return fetchExerciseByID(exerciseID)
}

func fetchExercises() ([]Exercise, error) {
	rows, err := dbConn.Query(`
        SELECT e.id, e.name, e.description, e.photo, e.is_bodyweight,
            COALESCE(json_agg(mg.name ORDER BY mg.name) FILTER (WHERE mg.name IS NOT NULL), '[]')
        FROM exercises e
        LEFT JOIN exercise_muscle_group emg ON emg.exercise_id = e.id
        LEFT JOIN muscle_groups mg ON mg.id = emg.muscle_group_id AND mg.deleted_at IS NULL
        WHERE e.deleted_at IS NULL
        GROUP BY e.id
        ORDER BY e.name;`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var exercises []Exercise
	for rows.Next() {
		var ex Exercise
		var muscleGroups []byte
		if err := rows.Scan(&ex.ID, &ex.Name, &ex.Description, &ex.Photo, &ex.IsBodyweight, &muscleGroups); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(muscleGroups, &ex.MuscleGroups)
		exercises = append(exercises, ex)
	}
	return exercises, nil
}

func fetchExerciseByID(id int) (Exercise, error) {
	var ex Exercise
	var muscleGroups []byte
	err := dbConn.QueryRow(`
        SELECT e.id, e.name, e.description, e.photo, e.is_bodyweight,
            COALESCE(json_agg(mg.name ORDER BY mg.name) FILTER (WHERE mg.name IS NOT NULL), '[]')
        FROM exercises e
        LEFT JOIN exercise_muscle_group emg ON emg.exercise_id = e.id
        LEFT JOIN muscle_groups mg ON mg.id = emg.muscle_group_id
        WHERE e.id = $1 AND e.deleted_at IS NULL
        GROUP BY e.id;`, id).Scan(&ex.ID, &ex.Name, &ex.Description, &ex.Photo, &ex.IsBodyweight, &muscleGroups)
	if err != nil {
		return Exercise{}, err
	}
	_ = json.Unmarshal(muscleGroups, &ex.MuscleGroups)
	return ex, nil
}

func fetchWorkoutTemplatesForUser(userID int) ([]WorkoutTemplate, error) {
	rows, err := dbConn.Query(`
        SELECT t.id, t.user_id, t.name, t.description, t.is_official, u.username,
            COALESCE(json_agg(json_build_object(
                'id', te.id,
                'exerciseId', te.exercise_id,
                'exerciseName', e.name,
                'setsPlanned', te.sets_planned,
                'repsPlanned', te.reps_planned,
                'restSec', te.rest_sec,
                'orderIndex', te.order_index
            ) ORDER BY te.order_index) FILTER (WHERE te.id IS NOT NULL), '[]') AS sets
        FROM workout_templates t
        JOIN users u ON u.id = t.user_id
        LEFT JOIN template_exercises te ON te.template_id = t.id
        LEFT JOIN exercises e ON e.id = te.exercise_id AND e.deleted_at IS NULL
        WHERE t.deleted_at IS NULL AND (t.is_official = TRUE OR t.user_id = $1)
        GROUP BY t.id, u.username
        ORDER BY t.is_official DESC, t.id;`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var templates []WorkoutTemplate
	for rows.Next() {
		var tmpl WorkoutTemplate
		var setsRaw []byte
		var description sql.NullString
		if err := rows.Scan(&tmpl.ID, &tmpl.UserID, &tmpl.Name, &description, &tmpl.IsOfficial, &tmpl.AuthorName, &setsRaw); err != nil {
			return nil, err
		}
		tmpl.Description = nullStringToPtr(description)
		_ = json.Unmarshal(setsRaw, &tmpl.Sets)
		templates = append(templates, tmpl)
	}
	return templates, nil
}

func fetchWorkoutTemplateByID(id int) (WorkoutTemplate, error) {
	var tmpl WorkoutTemplate
	var setsRaw []byte
	var description sql.NullString
	err := dbConn.QueryRow(`
        SELECT t.id, t.user_id, t.name, t.description, t.is_official, COALESCE(u.username,''),
            COALESCE(json_agg(json_build_object(
                'id', te.id,
                'exerciseId', te.exercise_id,
                'exerciseName', e.name,
                'setsPlanned', te.sets_planned,
                'repsPlanned', te.reps_planned,
                'restSec', te.rest_sec,
                'orderIndex', te.order_index
            ) ORDER BY te.order_index) FILTER (WHERE te.id IS NOT NULL), '[]') AS sets
        FROM workout_templates t
        LEFT JOIN users u ON u.id = t.user_id
        LEFT JOIN template_exercises te ON te.template_id = t.id
        LEFT JOIN exercises e ON e.id = te.exercise_id
        WHERE t.id = $1 AND t.deleted_at IS NULL
        GROUP BY t.id, u.username;`, id).Scan(&tmpl.ID, &tmpl.UserID, &tmpl.Name, &description, &tmpl.IsOfficial, &tmpl.AuthorName, &setsRaw)
	if err != nil {
		return WorkoutTemplate{}, err
	}
	tmpl.Description = nullStringToPtr(description)
	_ = json.Unmarshal(setsRaw, &tmpl.Sets)
	return tmpl, nil
}

func insertWorkoutTemplate(template WorkoutTemplate) (WorkoutTemplate, error) {
	tx, err := dbConn.Begin()
	if err != nil {
		return WorkoutTemplate{}, err
	}
	defer tx.Rollback()

	err = tx.QueryRow(
		"INSERT INTO workout_templates (user_id, name, description) VALUES ($1, $2, $3) RETURNING id",
		template.UserID, template.Name, nullStringPtr(template.Description),
	).Scan(&template.ID)
	if err != nil {
		return WorkoutTemplate{}, err
	}

	for idx, set := range template.Sets {
		_, err := tx.Exec(
			"INSERT INTO template_exercises (template_id, exercise_id, sets_planned, reps_planned, rest_sec, order_index) VALUES ($1, $2, $3, $4, $5, $6)",
			template.ID, set.ExerciseID, set.SetsPlanned, set.RepsPlanned, set.RestSec, idx+1,
		)
		if err != nil {
			return WorkoutTemplate{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return WorkoutTemplate{}, err
	}
	return fetchWorkoutTemplateByID(template.ID)
}

func updateWorkoutTemplate(template WorkoutTemplate) (WorkoutTemplate, error) {
	tx, err := dbConn.Begin()
	if err != nil {
		return WorkoutTemplate{}, err
	}
	defer tx.Rollback()

	_, err = tx.Exec(
		"UPDATE workout_templates SET name = $1, description = $2 WHERE id = $3",
		template.Name, nullStringPtr(template.Description), template.ID,
	)
	if err != nil {
		return WorkoutTemplate{}, err
	}

	_, err = tx.Exec("DELETE FROM template_exercises WHERE template_id = $1", template.ID)
	if err != nil {
		return WorkoutTemplate{}, err
	}

	for idx, set := range template.Sets {
		_, err := tx.Exec(
			"INSERT INTO template_exercises (template_id, exercise_id, sets_planned, reps_planned, rest_sec, order_index) VALUES ($1, $2, $3, $4, $5, $6)",
			template.ID, set.ExerciseID, set.SetsPlanned, set.RepsPlanned, set.RestSec, idx+1,
		)
		if err != nil {
			return WorkoutTemplate{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return WorkoutTemplate{}, err
	}
	return fetchWorkoutTemplateByID(template.ID)
}

func softDeleteWorkoutTemplate(id int, userID int) error {
	_, err := dbConn.Exec(
		"UPDATE workout_templates SET deleted_at = NOW() WHERE id = $1 AND user_id = $2 AND is_official = FALSE AND deleted_at IS NULL",
		id, userID,
	)
	return err
}

func fetchWorkoutSessions(userID int) ([]WorkoutSession, error) {
	rows, err := dbConn.Query(
		"SELECT id, user_id, template_id, template_name, started_at, duration_min, mood, completed_at, notes FROM workout_sessions WHERE user_id = $1 ORDER BY started_at DESC",
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var sessions []WorkoutSession
	for rows.Next() {
		var s WorkoutSession
		var templateID sql.NullInt64
		var completedAt sql.NullString
		var notes sql.NullString
		err := rows.Scan(&s.ID, &s.UserID, &templateID, &s.TemplateName, &s.StartedAt, &s.DurationMin, &s.Mood, &completedAt, &notes)
		if err != nil {
			return nil, err
		}
		if templateID.Valid {
			id := int(templateID.Int64)
			s.TemplateID = &id
		}
		if completedAt.Valid {
			s.CompletedAt = &completedAt.String
		}
		if notes.Valid {
			s.Notes = &notes.String
		} else {
			s.Notes = nil
		}
		sessions = append(sessions, s)
	}
	return sessions, nil
}

func insertWorkoutSession(session WorkoutSession) (WorkoutSession, error) {
	tx, err := dbConn.Begin()
	if err != nil {
		return WorkoutSession{}, err
	}
	defer tx.Rollback()

	var templateID sql.NullInt64
	if session.TemplateID != nil {
		templateID = sql.NullInt64{Int64: int64(*session.TemplateID), Valid: true}
	}

	err = tx.QueryRow(
		"INSERT INTO workout_sessions (user_id, template_id, template_name, started_at, duration_min, mood, completed_at, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id",
		session.UserID, templateID, session.TemplateName, session.StartedAt, session.DurationMin, session.Mood, nullStringPtr(session.CompletedAt), nullStringPtr(session.Notes),
	).Scan(&session.ID)
	if err != nil {
		return WorkoutSession{}, err
	}

	for idx, set := range session.Sets {
		_, err := tx.Exec(
			"INSERT INTO workout_sets (workout_log_id, exercise_id, set_number, weight_kg, reps_done, is_completed) VALUES ($1, $2, $3, $4, $5, $6)",
			session.ID, set.ExerciseID, idx+1, set.WeightKg, set.RepsDone, set.IsCompleted,
		)
		if err != nil {
			return WorkoutSession{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return WorkoutSession{}, err
	}
	return fetchWorkoutSessionByID(session.ID, session.UserID)
}

func fetchWorkoutSessionByID(id int, userID int) (WorkoutSession, error) {
	var session WorkoutSession
	var templateID sql.NullInt64
	var completedAt sql.NullString
	var notes sql.NullString
	err := dbConn.QueryRow(
		"SELECT id, user_id, template_id, template_name, started_at, duration_min, mood, completed_at, notes FROM workout_sessions WHERE id = $1 AND user_id = $2",
		id, userID,
	).Scan(&session.ID, &session.UserID, &templateID, &session.TemplateName, &session.StartedAt, &session.DurationMin, &session.Mood, &completedAt, &notes)
	if err != nil {
		return WorkoutSession{}, err
	}
	if templateID.Valid {
		tmp := int(templateID.Int64)
		session.TemplateID = &tmp
	}
	if completedAt.Valid {
		session.CompletedAt = &completedAt.String
	}
	if notes.Valid {
		session.Notes = &notes.String
	} else {
		session.Notes = nil
	}

	rows, err := dbConn.Query(
		"SELECT id, workout_log_id, exercise_id, set_number, weight_kg, reps_done, is_completed FROM workout_sets WHERE workout_log_id = $1 ORDER BY set_number ASC",
		session.ID,
	)
	if err != nil {
		return WorkoutSession{}, err
	}
	defer rows.Close()

	for rows.Next() {
		var set WorkoutSet
		err := rows.Scan(&set.ID, &set.WorkoutLogID, &set.ExerciseID, &set.SetNumber, &set.WeightKg, &set.RepsDone, &set.IsCompleted)
		if err != nil {
			return WorkoutSession{}, err
		}
		session.Sets = append(session.Sets, set)
	}
	return session, nil
}

func updateWorkoutSession(session WorkoutSession) (WorkoutSession, error) {
	tx, err := dbConn.Begin()
	if err != nil {
		return WorkoutSession{}, err
	}
	defer tx.Rollback()

	_, err = tx.Exec(
		"UPDATE workout_sessions SET duration_min = $1, mood = $2, completed_at = COALESCE($3, completed_at), notes = $4 WHERE id = $5 AND user_id = $6",
		session.DurationMin, session.Mood, nullStringPtr(session.CompletedAt), nullStringPtr(session.Notes), session.ID, session.UserID,
	)
	if err != nil {
		return WorkoutSession{}, err
	}

	for _, set := range session.Sets {
		_, err = tx.Exec(
			"UPDATE workout_sets SET weight_kg = $1, reps_done = $2, is_completed = $3 WHERE workout_log_id = $4 AND set_number = $5",
			set.WeightKg, set.RepsDone, set.IsCompleted, session.ID, set.SetNumber,
		)
		if err != nil {
			return WorkoutSession{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return WorkoutSession{}, err
	}
	return fetchWorkoutSessionByID(session.ID, session.UserID)
}

func nullString(value string) sql.NullString {
	if strings.TrimSpace(value) == "" {
		return sql.NullString{}
	}
	return sql.NullString{String: value, Valid: true}
}

func nullStringPtr(value *string) sql.NullString {
	if value == nil || strings.TrimSpace(*value) == "" {
		return sql.NullString{}
	}
	return sql.NullString{String: *value, Valid: true}
}

func nullStringToPtr(ns sql.NullString) *string {
	if !ns.Valid {
		return nil
	}
	value := ns.String
	return &value
}
