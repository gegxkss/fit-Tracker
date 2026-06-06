package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestNullStringHelpers(t *testing.T) {
	ns := nullString("")
	if ns.Valid {
		t.Fatalf("expected empty nullString to be invalid")
	}

	s := "hello"
	nsp := nullStringPtr(&s)
	if !nsp.Valid || nsp.String != "hello" {
		t.Fatalf("expected nullStringPtr to be valid and contain value, got: %+v", nsp)
	}

	got := nullStringToPtr(nsp)
	if got == nil || *got != "hello" {
		t.Fatalf("nullStringToPtr roundtrip failed: %v", got)
	}
}

func TestParseUserID(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/", nil)
	// missing header -> error
	if _, err := parseUserID(req); err == nil {
		t.Fatalf("expected error when X-User-Id missing")
	}

	req.Header.Set("X-User-Id", "abc")
	if _, err := parseUserID(req); err == nil {
		t.Fatalf("expected error for non-numeric X-User-Id")
	}

	req.Header.Set("X-User-Id", "1")
	id, err := parseUserID(req)
	if err != nil {
		t.Fatalf("unexpected error parsing user id: %v", err)
	}
	if id != 1 {
		t.Fatalf("expected id 1, got %d", id)
	}
}

func TestHashAndVerifyPassword(t *testing.T) {
	pass := "s3cr3t"
	hashed, err := hashPassword(pass)
	if err != nil {
		t.Fatalf("hashPassword error: %v", err)
	}
	if hashed == "" || !strings.Contains(hashed, ":") {
		t.Fatalf("unexpected hash format: %q", hashed)
	}
	if !verifyPassword(hashed, pass) {
		t.Fatalf("verifyPassword failed for correct password")
	}
	if verifyPassword(hashed, "wrong") {
		t.Fatalf("verifyPassword returned true for wrong password")
	}
}

func TestReadJSONWriteJSON(t *testing.T) {
	// successful read
	req := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(`{"name":"bob"}`))
	var payload struct {
		Name string `json:"name"`
	}
	if err := readJSON(req, &payload); err != nil {
		t.Fatalf("readJSON failed: %v", err)
	}
	if payload.Name != "bob" {
		t.Fatalf("unexpected payload: %v", payload)
	}

	// empty body -> error
	reqEmpty := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(""))
	var p2 struct {
		X string `json:"x"`
	}
	if err := readJSON(reqEmpty, &p2); err == nil {
		t.Fatalf("expected error for empty body")
	}

	// writeJSON with nil data should write 'null'
	rr := httptest.NewRecorder()
	writeJSON(rr, http.StatusNoContent, nil)
	if rr.Code != http.StatusNoContent {
		t.Fatalf("expected status 204, got %d", rr.Code)
	}
	if strings.TrimSpace(rr.Body.String()) != "null" {
		t.Fatalf("expected body 'null', got: %q", rr.Body.String())
	}
}
