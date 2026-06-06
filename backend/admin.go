package main

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
)

type adminUserRow struct {
	ID        int     `json:"id"`
	Email     string  `json:"email"`
	Username  string  `json:"username"`
	Role      string  `json:"role"`
	RoleLabel string  `json:"roleLabel"`
	CreatedAt string  `json:"createdAt"`
	Status    string  `json:"status"`
	DeletedAt *string `json:"deletedAt,omitempty"`
}

type adminExerciseRow struct {
	ID              int      `json:"id"`
	Name            string   `json:"name"`
	Description     string   `json:"description"`
	MuscleGroups    string   `json:"muscleGroups"`
	IsBodyweight    bool     `json:"isBodyweight"`
	IsBodyweightLbl string   `json:"isBodyweightLabel"`
	Status          string   `json:"status"`
	MuscleList      []string `json:"muscleGroupsList,omitempty"`
}

type adminMuscleGroupRow struct {
	ID     int    `json:"id"`
	Name   string `json:"name"`
	Status string `json:"status"`
}

type adminTemplateRow struct {
	ID           int                `json:"id"`
	Name         string             `json:"name"`
	Description  string             `json:"description"`
	AuthorName   string             `json:"authorName"`
	Exercises    string             `json:"exercisesSummary"`
	IsOfficial   bool               `json:"isOfficial"`
	Status       string             `json:"status"`
	Sets         []TemplateExercise `json:"sets,omitempty"`
}

type adminMeasurementRow struct {
	ID         int     `json:"id"`
	UserName   string  `json:"userName"`
	UserEmail  string  `json:"userEmail"`
	LogDate    string  `json:"logDate"`
	WeightKg   float64 `json:"weightKg"`
	ChestCm    string  `json:"chestCm"`
	WaistCm    string  `json:"waistCm"`
	HipsCm     string  `json:"hipsCm"`
}

func adminRouter(w http.ResponseWriter, r *http.Request) {
	if _, err := requireAdmin(r); err != nil {
		writeJSON(w, http.StatusForbidden, apiError{Error: err.Error()})
		return
	}

	path := strings.TrimPrefix(r.URL.Path, "/api/admin/")
	switch {
	case path == "stats" && r.Method == http.MethodGet:
		adminStatsHandler(w, r)
	case path == "users" || strings.HasPrefix(path, "users/"):
		adminUsersHandler(w, r, path)
	case path == "exercises" || strings.HasPrefix(path, "exercises/"):
		adminExercisesHandler(w, r, path)
	case path == "muscle-groups" || strings.HasPrefix(path, "muscle-groups/"):
		adminMuscleGroupsHandler(w, r, path)
	case path == "official-templates" || strings.HasPrefix(path, "official-templates/"):
		adminOfficialTemplatesHandler(w, r, path)
	case path == "measurements" && r.Method == http.MethodGet:
		adminMeasurementsHandler(w, r)
	default:
		writeJSON(w, http.StatusNotFound, apiError{Error: "not found"})
	}
}

func adminStatsHandler(w http.ResponseWriter, r *http.Request) {
	var users, exercises, templates, measurements int
	_ = dbConn.QueryRow("SELECT COUNT(1) FROM users WHERE deleted_at IS NULL").Scan(&users)
	_ = dbConn.QueryRow("SELECT COUNT(1) FROM exercises WHERE deleted_at IS NULL").Scan(&exercises)
	_ = dbConn.QueryRow("SELECT COUNT(1) FROM workout_templates WHERE deleted_at IS NULL AND is_official = TRUE").Scan(&templates)
	_ = dbConn.QueryRow("SELECT COUNT(1) FROM body_measurements").Scan(&measurements)
	writeJSON(w, http.StatusOK, map[string]int{
		"activeUsers": users, "exercises": exercises,
		"officialPrograms": templates, "measurements": measurements,
	})
}

func roleLabel(role string) string {
	if role == "admin" {
		return "Администратор"
	}
	return "Пользователь"
}

func adminUsersHandler(w http.ResponseWriter, r *http.Request, path string) {
	idPart := strings.TrimPrefix(path, "users/")
	if idPart != "users" && idPart != "" {
		id, err := strconv.Atoi(strings.Split(idPart, "/")[0])
		if err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid id"})
			return
		}
		switch r.Method {
		case http.MethodPut:
			var req struct {
				Role string `json:"role"`
			}
			if err := readJSON(r, &req); err != nil {
				writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
				return
			}
			if req.Role != "user" && req.Role != "admin" {
				writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid role"})
				return
			}
			_, err = dbConn.Exec("UPDATE users SET role = $1 WHERE id = $2", req.Role, id)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
		case http.MethodDelete:
			_, err = dbConn.Exec("UPDATE users SET deleted_at = NOW() WHERE id = $1 AND role != 'admin'", id)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			w.WriteHeader(http.StatusNoContent)
		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
		return
	}

	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	showDeleted := r.URL.Query().Get("showDeleted") == "true"
	q := `
		SELECT id, email, username, role, created_at, deleted_at
		FROM users`
	if !showDeleted {
		q += " WHERE deleted_at IS NULL"
	}
	q += " ORDER BY id"
	rows, err := dbConn.Query(q)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}
	defer rows.Close()
	var list []adminUserRow
	for rows.Next() {
		var row adminUserRow
		var deletedAt sql.NullTime
		if err := rows.Scan(&row.ID, &row.Email, &row.Username, &row.Role, &row.CreatedAt, &deletedAt); err != nil {
			continue
		}
		row.RoleLabel = roleLabel(row.Role)
		if deletedAt.Valid {
			row.Status = "Удалён"
			t := deletedAt.Time.Format("2006-01-02")
			row.DeletedAt = &t
		} else {
			row.Status = "Активен"
		}
		list = append(list, row)
	}
	writeJSON(w, http.StatusOK, list)
}

func adminExercisesHandler(w http.ResponseWriter, r *http.Request, path string) {
	idPart := strings.TrimPrefix(path, "exercises/")
	if idPart != "exercises" && idPart != "" {
		id, err := strconv.Atoi(strings.Split(idPart, "/")[0])
		if err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid id"})
			return
		}
		if r.Method == http.MethodDelete {
			_, err = dbConn.Exec("UPDATE exercises SET deleted_at = NOW() WHERE id = $1", id)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method == http.MethodPut {
			var req struct {
				Name         string   `json:"name"`
				Description  string   `json:"description"`
				IsBodyweight bool     `json:"isBodyweight"`
				MuscleGroups []string `json:"muscleGroups"`
			}
			if err := readJSON(r, &req); err != nil {
				writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
				return
			}
			_, err = dbConn.Exec(
				"UPDATE exercises SET name = $1, description = $2, is_bodyweight = $3 WHERE id = $4",
				req.Name, nullString(req.Description), req.IsBodyweight, id,
			)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			_, _ = dbConn.Exec("DELETE FROM exercise_muscle_group WHERE exercise_id = $1", id)
			for _, g := range req.MuscleGroups {
				g = strings.TrimSpace(g)
				if g == "" {
					continue
				}
				var gid int
				_ = dbConn.QueryRow(
					"INSERT INTO muscle_groups (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
					g,
				).Scan(&gid)
				_, _ = dbConn.Exec(
					"INSERT INTO exercise_muscle_group (exercise_id, muscle_group_id, is_primary) VALUES ($1, $2, TRUE)",
					id, gid,
				)
			}
			ex, _ := fetchExerciseByID(id)
			writeJSON(w, http.StatusOK, ex)
			return
		}
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}

	switch r.Method {
	case http.MethodGet:
		list, err := adminListExercises(r.URL.Query().Get("showDeleted") == "true")
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, list)
	case http.MethodPost:
		var req struct {
			Name         string   `json:"name"`
			Description  string   `json:"description"`
			IsBodyweight bool     `json:"isBodyweight"`
			MuscleGroups []string `json:"muscleGroups"`
		}
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		created, err := insertExercise(req.Name, req.Description, req.IsBodyweight, req.MuscleGroups)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, created)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func adminListExercises(showDeleted bool) ([]adminExerciseRow, error) {
	q := `
		SELECT e.id, e.name, COALESCE(e.description,''), e.is_bodyweight, e.deleted_at,
			COALESCE(string_agg(mg.name, ', ' ORDER BY mg.name), '')
		FROM exercises e
		LEFT JOIN exercise_muscle_group emg ON emg.exercise_id = e.id
		LEFT JOIN muscle_groups mg ON mg.id = emg.muscle_group_id AND mg.deleted_at IS NULL
	`
	if !showDeleted {
		q += " WHERE e.deleted_at IS NULL"
	}
	q += " GROUP BY e.id ORDER BY e.name"
	rows, err := dbConn.Query(q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []adminExerciseRow
	for rows.Next() {
		var row adminExerciseRow
		var deletedAt sql.NullTime
		if err := rows.Scan(&row.ID, &row.Name, &row.Description, &row.IsBodyweight, &deletedAt, &row.MuscleGroups); err != nil {
			continue
		}
		if row.IsBodyweight {
			row.IsBodyweightLbl = "С весом тела"
		} else {
			row.IsBodyweightLbl = "С отягощением"
		}
		if deletedAt.Valid {
			row.Status = "Удалено"
		} else {
			row.Status = "Активно"
		}
		if row.MuscleGroups != "" {
			row.MuscleList = strings.Split(row.MuscleGroups, ", ")
		}
		list = append(list, row)
	}
	return list, nil
}

func adminMuscleGroupsHandler(w http.ResponseWriter, r *http.Request, path string) {
	idPart := strings.TrimPrefix(path, "muscle-groups/")
	if idPart != "muscle-groups" && idPart != "" {
		id, err := strconv.Atoi(strings.Split(idPart, "/")[0])
		if err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid id"})
			return
		}
		if r.Method == http.MethodDelete {
			_, err = dbConn.Exec("UPDATE muscle_groups SET deleted_at = NOW() WHERE id = $1", id)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	switch r.Method {
	case http.MethodGet:
		rows, err := dbConn.Query(`
			SELECT id, name, deleted_at FROM muscle_groups ORDER BY name`)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		defer rows.Close()
		var list []adminMuscleGroupRow
		for rows.Next() {
			var row adminMuscleGroupRow
			var deletedAt sql.NullTime
			_ = rows.Scan(&row.ID, &row.Name, &deletedAt)
			if deletedAt.Valid {
				row.Status = "Удалена"
			} else {
				row.Status = "Активна"
			}
			list = append(list, row)
		}
		writeJSON(w, http.StatusOK, list)
	case http.MethodPost:
		var req struct {
			Name string `json:"name"`
		}
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		var id int
		err := dbConn.QueryRow(
			"INSERT INTO muscle_groups (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET deleted_at = NULL RETURNING id",
			strings.TrimSpace(req.Name),
		).Scan(&id)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, adminMuscleGroupRow{ID: id, Name: req.Name, Status: "Активна"})
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func adminOfficialTemplatesHandler(w http.ResponseWriter, r *http.Request, path string) {
	adminID, _ := requireAdmin(r)
	idPart := strings.TrimPrefix(path, "official-templates/")
	if idPart != "official-templates" && idPart != "" {
		id, err := strconv.Atoi(strings.Split(idPart, "/")[0])
		if err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: "invalid id"})
			return
		}
		switch r.Method {
		case http.MethodGet:
			tmpl, err := fetchWorkoutTemplateByID(id)
			if err != nil {
				writeJSON(w, http.StatusNotFound, apiError{Error: "not found"})
				return
			}
			writeJSON(w, http.StatusOK, tmpl)
		case http.MethodPut:
			var req WorkoutTemplate
			if err := readJSON(r, &req); err != nil {
				writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
				return
			}
			req.ID = id
			req.UserID = adminID
			req.IsOfficial = true
			updated, err := updateWorkoutTemplate(req)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			_, _ = dbConn.Exec("UPDATE workout_templates SET is_official = TRUE WHERE id = $1", id)
			writeJSON(w, http.StatusOK, updated)
		case http.MethodDelete:
			_, err = dbConn.Exec("UPDATE workout_templates SET deleted_at = NOW() WHERE id = $1", id)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
				return
			}
			w.WriteHeader(http.StatusNoContent)
		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
		return
	}

	switch r.Method {
	case http.MethodGet:
		list, err := adminListOfficialTemplates(r.URL.Query().Get("showDeleted") == "true")
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, list)
	case http.MethodPost:
		var req WorkoutTemplate
		if err := readJSON(r, &req); err != nil {
			writeJSON(w, http.StatusBadRequest, apiError{Error: err.Error()})
			return
		}
		req.UserID = adminID
		req.IsOfficial = true
		created, err := insertWorkoutTemplateOfficial(req)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
			return
		}
		writeJSON(w, http.StatusCreated, created)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}

func insertWorkoutTemplateOfficial(template WorkoutTemplate) (WorkoutTemplate, error) {
	tmpl, err := insertWorkoutTemplate(template)
	if err != nil {
		return WorkoutTemplate{}, err
	}
	_, err = dbConn.Exec("UPDATE workout_templates SET is_official = TRUE WHERE id = $1", tmpl.ID)
	if err != nil {
		return WorkoutTemplate{}, err
	}
	return fetchWorkoutTemplateByID(tmpl.ID)
}

func adminListOfficialTemplates(showDeleted bool) ([]adminTemplateRow, error) {
	q := `
		SELECT t.id, t.name, COALESCE(t.description,''), u.username, t.is_official, t.deleted_at,
			COALESCE(json_agg(e.name ORDER BY te.order_index) FILTER (WHERE e.name IS NOT NULL), '[]')
		FROM workout_templates t
		JOIN users u ON u.id = t.user_id
		LEFT JOIN template_exercises te ON te.template_id = t.id
		LEFT JOIN exercises e ON e.id = te.exercise_id
		WHERE t.is_official = TRUE`
	if !showDeleted {
		q += " AND t.deleted_at IS NULL"
	}
	q += " GROUP BY t.id, u.username ORDER BY t.id DESC"
	rows, err := dbConn.Query(q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []adminTemplateRow
	for rows.Next() {
		var row adminTemplateRow
		var deletedAt sql.NullTime
		var namesRaw []byte
		if err := rows.Scan(&row.ID, &row.Name, &row.Description, &row.AuthorName, &row.IsOfficial, &deletedAt, &namesRaw); err != nil {
			continue
		}
		var names []string
		_ = json.Unmarshal(namesRaw, &names)
		row.Exercises = strings.Join(names, " → ")
		if deletedAt.Valid {
			row.Status = "Удалена"
		} else {
			row.Status = "Опубликована"
		}
		list = append(list, row)
	}
	return list, nil
}

func adminMeasurementsHandler(w http.ResponseWriter, r *http.Request) {
	userFilter := strings.TrimSpace(r.URL.Query().Get("user"))
	q := `
		SELECT bm.id, u.username, u.email, bm.log_date, bm.weight_kg,
			bm.chest_cm, bm.waist_cm, bm.hips_cm
		FROM body_measurements bm
		JOIN users u ON u.id = bm.user_id
		WHERE u.deleted_at IS NULL`
	args := []any{}
	if userFilter != "" {
		q += " AND (LOWER(u.username) LIKE $1 OR LOWER(u.email) LIKE $1)"
		args = append(args, "%"+strings.ToLower(userFilter)+"%")
	}
	q += " ORDER BY bm.log_date DESC LIMIT 200"
	rows, err := dbConn.Query(q, args...)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, apiError{Error: err.Error()})
		return
	}
	defer rows.Close()
	var list []adminMeasurementRow
	for rows.Next() {
		var row adminMeasurementRow
		var chest, waist, hips sql.NullFloat64
		if err := rows.Scan(&row.ID, &row.UserName, &row.UserEmail, &row.LogDate, &row.WeightKg, &chest, &waist, &hips); err != nil {
			continue
		}
		row.ChestCm = formatCm(chest)
		row.WaistCm = formatCm(waist)
		row.HipsCm = formatCm(hips)
		list = append(list, row)
	}
	writeJSON(w, http.StatusOK, list)
}

func formatCm(v sql.NullFloat64) string {
	if !v.Valid {
		return "—"
	}
	return strconv.FormatFloat(v.Float64, 'f', 1, 64)
}
