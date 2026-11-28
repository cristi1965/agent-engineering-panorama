// This executable is a deterministic evidence harness, not an LLM agent.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
)

type Request struct {
	User      string `json:"user"`
	Project   string `json:"project"`
	Env       string `json:"env"`
	PRD       string `json:"prd"`
	RequestID string `json:"requestID"`
}
type Evidence struct {
	ID         string `json:"id"`
	Kind       string `json:"kind"`
	Project    string `json:"project"`
	Env        string `json:"env"`
	PRD        string `json:"prd"`
	Commit     string `json:"commit"`
	WebCommit  string `json:"webCommit"`
	APICommit  string `json:"apiCommit"`
	RequestID  string `json:"requestID"`
	Rule       string `json:"rule"`
	Field      string `json:"field"`
	Optimistic bool   `json:"optimistic"`
	Status     int    `json:"status"`
	Code       string `json:"code"`
}
type Fixture struct {
	Name         string     `json:"name"`
	Request      Request    `json:"request"`
	AllowedUsers []string   `json:"allowedUsers"`
	Materials    []Evidence `json:"materials"`
	LogTimeout   bool       `json:"logTimeout"`
	Expected     string     `json:"expected"`
}
type Step struct {
	Action string `json:"action"`
	Detail string `json:"detail"`
}
type Result struct {
	Name        string   `json:"name"`
	Status      string   `json:"status"`
	EvidenceIDs []string `json:"evidenceIDs"`
	RootCause   string   `json:"rootCause,omitempty"`
	Reason      string   `json:"reason"`
	Steps       []Step   `json:"steps"`
}

// Model chooses only the next read. Authorization and confirmation remain outside it.
type Model interface {
	Plan(available map[string]Evidence) string
}
type FixedModel struct{}

func (FixedModel) Plan(a map[string]Evidence) string {
	for _, k := range []string{"prd", "deployment", "web", "api", "log"} {
		if _, ok := a[k]; !ok {
			return k
		}
	}
	return "evaluate"
}

// Connector must return provenance fields unchanged; callers must still validate them.
type Connector interface {
	Read(context.Context, string) (Evidence, error)
}
type FixtureConnector struct{ Fixture Fixture }

var errMissing = errors.New("material missing")

func (c FixtureConnector) Read(ctx context.Context, kind string) (Evidence, error) {
	if err := ctx.Err(); err != nil {
		return Evidence{}, err
	}
	if kind == "log" && c.Fixture.LogTimeout {
		return Evidence{}, context.DeadlineExceeded
	}
	for _, e := range c.Fixture.Materials {
		if e.Kind == kind {
			return e, nil
		}
	}
	return Evidence{}, errMissing
}
func Run(ctx context.Context, f Fixture, m Model, c Connector) Result {
	r := Result{Name: f.Name, Status: "needs_info", EvidenceIDs: []string{}, Steps: []Step{}}
	authorized := false
	for _, u := range f.AllowedUsers {
		if u == f.Request.User && u != "" {
			authorized = true
		}
	}
	if !authorized {
		r.Status = "denied"
		r.Reason = "user is not authorized; no material was read"
		return r
	}
	q := f.Request
	if q.Project == "" || q.Env == "" || q.PRD == "" || q.RequestID == "" {
		r.Reason = "request requires project, env, PRD and request ID"
		return r
	}
	a := map[string]Evidence{}
	ids := map[string]bool{}
	for n := 0; n < 6; n++ {
		next := m.Plan(a)
		r.Steps = append(r.Steps, Step{"plan", "next=" + next + "; read missing material before deciding"})
		if next == "evaluate" {
			break
		}
		switch next {
		case "prd", "deployment", "web", "api", "log":
		default:
			r.Status = "tool_error"
			r.Reason = "unsupported model read"
			return r
		}
		if _, ok := a[next]; ok {
			r.Status = "tool_error"
			r.Reason = "planner repeated an available material"
			return r
		}
		e, err := c.Read(ctx, next)
		if err != nil {
			if errors.Is(err, errMissing) {
				r.Reason = "missing material: " + next
			} else {
				r.Status = "tool_error"
				r.Reason = "connector failed reading " + next + ": " + err.Error()
			}
			return r
		}
		r.Steps = append(r.Steps, Step{"read", next + ":" + e.ID})
		if e.Kind != next || e.ID == "" || ids[e.ID] || e.Project != q.Project || e.Env != q.Env || e.PRD != q.PRD {
			r.Reason = "untrusted provenance or duplicate evidence: " + next
			return r
		}
		ids[e.ID] = true
		a[next] = e
		r.EvidenceIDs = append(r.EvidenceIDs, e.ID)
	}
	for _, k := range []string{"prd", "deployment", "web", "api", "log"} {
		if _, ok := a[k]; !ok {
			r.Reason = "incomplete evidence: " + k
			return r
		}
	}
	d, w, b, l, p := a["deployment"], a["web"], a["api"], a["log"], a["prd"]
	if d.WebCommit == "" || d.APICommit == "" || w.Commit != d.WebCommit || b.Commit != d.APICommit || l.WebCommit != d.WebCommit || l.APICommit != d.APICommit || l.RequestID != q.RequestID {
		r.Reason = "deployment, source commits and requested request ID must agree"
		return r
	}
	if p.Rule == "publish requires state=ready" && w.Field == "display_state" && w.Optimistic && b.Field == "state" && l.Status == 400 && l.Code == "FIELD_MISSING" {
		r.Status = "confirmed"
		r.Reason = "all required evidence matches the fixed publish mismatch pattern"
		r.RootCause = fmt.Sprintf("deployed web sends display_state while deployed API requires state; API rejects %s with FIELD_MISSING, but optimistic UI displays success", q.RequestID)
	} else {
		r.Reason = "evidence does not match a supported sufficient pattern; do not infer from error code alone"
	}
	return r
}
func main() {
	paths, err := filepath.Glob("fixtures/*.json")
	if err != nil || len(paths) == 0 {
		fmt.Fprintln(os.Stderr, "no fixtures found; run from this module directory")
		os.Exit(1)
	}
	sort.Strings(paths)
	counts := map[string]int{}
	matches := 0
	for _, path := range paths {
		data, err := os.ReadFile(path)
		if err != nil {
			panic(err)
		}
		var f Fixture
		if err = json.Unmarshal(data, &f); err != nil {
			panic(err)
		}
		r := Run(context.Background(), f, FixedModel{}, FixtureConnector{f})
		counts[r.Status]++
		if r.Status == f.Expected {
			matches++
		}
		out, _ := json.MarshalIndent(r, "", "  ")
		fmt.Println(string(out))
	}
	fmt.Printf("Simulation only: deterministic logic benchmark, NOT real LLM accuracy. cases=%d expectation_matches=%d counts=%v\n", len(paths), matches, counts)
	if matches != len(paths) {
		os.Exit(1)
	}
}
