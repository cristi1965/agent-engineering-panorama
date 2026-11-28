package main

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func normal(t *testing.T) Fixture {
	t.Helper()
	data, err := os.ReadFile("fixtures/01-normal.json")
	if err != nil {
		t.Fatal(err)
	}
	var f Fixture
	if err = json.Unmarshal(data, &f); err != nil {
		t.Fatal(err)
	}
	return f
}
func TestFixtures(t *testing.T) {
	paths, _ := filepath.Glob("fixtures/*.json")
	if len(paths) != 5 {
		t.Fatal(len(paths))
	}
	for _, p := range paths {
		t.Run(p, func(t *testing.T) {
			data, err := os.ReadFile(p)
			if err != nil {
				t.Fatal(err)
			}
			var f Fixture
			if err = json.Unmarshal(data, &f); err != nil {
				t.Fatal(err)
			}
			r := Run(context.Background(), f, FixedModel{}, FixtureConnector{f})
			if r.Status != f.Expected || (r.RootCause != "") != (r.Status == "confirmed") {
				t.Fatalf("%+v", r)
			}
		})
	}
}
func TestEvidenceConstraints(t *testing.T) {
	cases := []struct {
		name   string
		change func(*Fixture)
	}{
		{"wrong project recall", func(f *Fixture) { f.Materials[2].Project = "other" }},
		{"wrong environment", func(f *Fixture) { f.Materials[4].Env = "staging" }},
		{"wrong PRD", func(f *Fixture) { f.Materials[0].PRD = "old" }},
		{"wrong source version", func(f *Fixture) { f.Materials[2].Commit = "web-new" }},
		{"wrong log version", func(f *Fixture) { f.Materials[4].APICommit = "api-old" }},
		{"empty deployment version", func(f *Fixture) { f.Materials[1].WebCommit = "" }},
		{"wrong request ID", func(f *Fixture) { f.Materials[4].RequestID = "other" }},
		{"duplicate IDs", func(f *Fixture) { f.Materials[3].ID = f.Materials[2].ID }},
		{"empty ID", func(f *Fixture) { f.Materials[0].ID = "" }},
		{"error code alone", func(f *Fixture) { f.Materials[2].Field = "state" }},
		{"no optimistic success", func(f *Fixture) { f.Materials[2].Optimistic = false }},
		{"different PRD contract", func(f *Fixture) { f.Materials[0].Rule = "publish always allowed" }},
		{"different API contract", func(f *Fixture) { f.Materials[3].Field = "display_state" }},
		{"different response", func(f *Fixture) { f.Materials[4].Status = 200 }},
		{"missing request scope", func(f *Fixture) { f.Request.Env = "" }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			f := normal(t)
			tc.change(&f)
			r := Run(context.Background(), f, FixedModel{}, FixtureConnector{f})
			if r.Status != "needs_info" || r.RootCause != "" {
				t.Fatalf("unsafe confirmation: %+v", r)
			}
		})
	}
}

type spyConnector struct{ calls int }

func (c *spyConnector) Read(context.Context, string) (Evidence, error) {
	c.calls++
	return Evidence{}, errMissing
}
func TestDeniedBeforeRead(t *testing.T) {
	f := normal(t)
	f.Request.User = "outsider"
	c := &spyConnector{}
	r := Run(context.Background(), f, FixedModel{}, c)
	if r.Status != "denied" || c.calls != 0 || len(r.EvidenceIDs) != 0 {
		t.Fatalf("%+v calls=%d", r, c.calls)
	}
}
func TestPlanAndEvidence(t *testing.T) {
	f := normal(t)
	r := Run(context.Background(), f, FixedModel{}, FixtureConnector{f})
	if len(r.EvidenceIDs) != 5 || len(r.Steps) != 11 || r.Steps[0].Action != "plan" || r.Steps[1].Action != "read" || r.Steps[2].Detail != "next=deployment; read missing material before deciding" {
		t.Fatalf("%+v", r)
	}
}
