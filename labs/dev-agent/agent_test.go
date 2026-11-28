package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func setup(t *testing.T, p Provider) (*Agent, *Session) {
	t.Helper()
	st, err := OpenStore(filepath.Join(t.TempDir(), "s.json"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(st.Close)
	return &Agent{p, &Materials{Root: "materials"}, st, 20}, newSession(Scope{"release-console", "staging", "reader"})
}
func TestHTTPMultiTurn(t *testing.T) {
	turns := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		turns++
		if r.URL.Path != "/v1/chat/completions" || r.Header.Get("Authorization") != "Bearer test" {
			t.Error("bad request")
		}
		var req struct {
			Messages []Message `json:"messages"`
			Tools    []any     `json:"tools"`
			Stream   bool      `json:"stream"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			t.Error(err)
		}
		if len(req.Tools) != 2 || req.Stream {
			t.Error("tools/stream")
		}
		if turns > 1 && req.Messages[len(req.Messages)-1].Role != "tool" {
			t.Error("missing result")
		}
		m, _ := (Mock{}).Complete(r.Context(), req.Messages)
		finish := "stop"
		if len(m.Calls) > 0 {
			finish = "tool_calls"
		}
		json.NewEncoder(w).Encode(map[string]any{"choices": []any{map[string]any{"message": m, "finish_reason": finish}}})
	}))
	defer server.Close()
	a, s := setup(t, &HTTPProvider{BaseURL: server.URL + "/v1", Key: "test", Model: "test"})
	if err := a.Run(context.Background(), s); err != nil {
		t.Fatal(err)
	}
	if turns != 6 || !s.Done {
		t.Fatal(turns)
	}
	loaded, err := a.Store.Load()
	if err != nil || len(loaded.Messages) != len(s.Messages) {
		t.Fatal("snapshot")
	}
	reads := a.Materials.Reads
	if err = a.Run(context.Background(), loaded); err != nil || a.Materials.Reads != reads {
		t.Fatal("resume reread")
	}
}
func TestStrictBoundary(t *testing.T) {
	m := &Materials{Root: "materials"}
	for _, v := range []struct{ name, args string }{{"shell", "{}"}, {"read", `{"file":"../secret"}`}, {"read", `{"file":"prd.md","extra":1}`}, {"read", `{"file":null}`}, {"search", `{"query":""}`}, {"read", `{} {}`}} {
		var c Call
		c.Function.Name = v.name
		c.Function.Arguments = v.args
		if m.Execute(c).Error == "" {
			t.Error(v)
		}
	}
	if m.Reads != 0 {
		t.Fatal("invalid reads")
	}
	dir := t.TempDir()
	os.Symlink("../secret", filepath.Join(dir, "prd.md"))
	m.Root = dir
	if _, err := m.read("prd.md"); err == nil {
		t.Fatal("symlink")
	}
}

type countProvider struct{ calls int }

func (p *countProvider) Complete(context.Context, []Message) (Message, error) {
	p.calls++
	return Message{}, fmt.Errorf("called")
}
func TestDeniedCancel(t *testing.T) {
	p := &countProvider{}
	a, s := setup(t, p)
	s.Scope.User = "admin"
	if a.Run(context.Background(), s) == nil || p.calls != 0 || a.Materials.Reads != 0 {
		t.Fatal("denial")
	}
	s.Scope.User = "reader"
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if a.Run(ctx, s) == nil || p.calls != 0 {
		t.Fatal("cancel")
	}
}
func TestRecovery(t *testing.T) {
	a, s := setup(t, Mock{})
	m, _ := (Mock{}).Complete(context.Background(), s.Messages)
	s.Messages = append(s.Messages, m)
	a.Store.Save(s)
	s, _ = a.Store.Load()
	a.Budget = 0
	if a.Run(context.Background(), s) == nil {
		t.Fatal("budget")
	}
	if a.Materials.Reads != 1 {
		t.Fatal("recovery")
	}
	s, _ = a.Store.Load()
	a.Budget = 20
	if err := a.Run(context.Background(), s); err != nil {
		t.Fatal(err)
	}
	if a.Materials.Reads != 5 {
		t.Fatal("duplicate read", a.Materials.Reads)
	}
}
func TestEvidence(t *testing.T) {
	a, s := setup(t, Mock{})
	if err := a.Run(context.Background(), s); err != nil {
		t.Fatal(err)
	}
	if validate(s, encoded(Answer{"confirmed", "invented", []string{"fake:1@hash"}})) == nil {
		t.Fatal("fake accepted")
	}
	var refs []string
	for ref, e := range s.Evidence {
		if e.File != "deployment.md" {
			refs = append(refs, ref)
		}
	}
	if validate(s, encoded(Answer{"confirmed", "missing deployment", refs})) == nil {
		t.Fatal("missing deployment")
	}
	if err := validate(s, encoded(Answer{"insufficient", "deployment unavailable", refs})); err != nil {
		t.Fatal(err)
	}
}
func TestLongAndCancelHTTP(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/slow/chat/completions" {
			select {
			case <-r.Context().Done():
			case <-time.After(time.Second):
			}
			return
		}
		fmt.Fprint(w, strings.Repeat("x", 1048577))
	}))
	defer server.Close()
	p := &HTTPProvider{BaseURL: server.URL}
	if _, err := p.Complete(context.Background(), nil); err == nil {
		t.Fatal("long accepted")
	}
	p.BaseURL = server.URL + "/slow"
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	if _, err := p.Complete(ctx, nil); err == nil {
		t.Fatal("cancel ignored")
	}
}
func TestExclusive(t *testing.T) {
	a, _ := setup(t, Mock{})
	st, err := OpenStore(a.Store.Path)
	if err == nil {
		st.Close()
		t.Fatal("concurrent accepted")
	}
}

// A missing deployment is delivered as an ordinary tool error, so the model
// can explain the evidence gap instead of inventing a deployment identity.
type missingProvider struct{}

func (missingProvider) Complete(ctx context.Context, ms []Message) (Message, error) {
	if len(ms) == 2 {
		var c Call
		c.ID = "deployment"
		c.Type = "function"
		c.Function.Name = "read"
		c.Function.Arguments = `{"file":"deployment.md"}`
		return Message{Role: "assistant", Calls: []Call{c}}, nil
	}
	if len(ms) == 4 {
		var r Result
		json.Unmarshal([]byte(ms[3].Content), &r)
		if r.Error == "" {
			return Message{}, fmt.Errorf("expected missing deployment error")
		}
		var c Call
		c.ID = "prd"
		c.Type = "function"
		c.Function.Name = "read"
		c.Function.Arguments = `{"file":"prd.md"}`
		return Message{Role: "assistant", Calls: []Call{c}}, nil
	}
	var r Result
	json.Unmarshal([]byte(ms[len(ms)-1].Content), &r)
	return Message{Role: "assistant", Content: encoded(Answer{"insufficient", "需求要求成功后再提示，但部署材料缺失，不能确认根因。", []string{r.Evidence[0].Ref()}})}, nil
}
func TestMissingDeploymentToolLoop(t *testing.T) {
	a, s := setup(t, missingProvider{})
	dir := t.TempDir()
	b, err := os.ReadFile("materials/prd.md")
	if err != nil {
		t.Fatal(err)
	}
	if err = os.WriteFile(filepath.Join(dir, "prd.md"), b, 0600); err != nil {
		t.Fatal(err)
	}
	resolved, resolveErr := filepath.EvalSymlinks(dir)
	if resolveErr != nil {
		t.Fatal(resolveErr)
	}
	a.Materials.Root = resolved
	if err = a.Run(context.Background(), s); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(s.Messages[len(s.Messages)-1].Content, "insufficient") {
		t.Fatal("missing materials confirmed")
	}
}
func TestContextBudget(t *testing.T) {
	p := &countProvider{}
	a, s := setup(t, p)
	s.Messages[1].Content = strings.Repeat("x", 262145)
	if a.Run(context.Background(), s) == nil || p.calls != 0 {
		t.Fatal("context budget ignored")
	}
}

func TestCLICompletedRealResumeWithoutCredentials(t *testing.T) {
	a, s := setup(t, Mock{})
	if err := a.Run(context.Background(), s); err != nil {
		t.Fatal(err)
	}
	s.ProviderMode = "real"
	if err := a.Store.Save(s); err != nil {
		t.Fatal(err)
	}
	a.Store.Close()
	t.Setenv("DEV_AGENT_PROVIDER", "real")
	t.Setenv("OPENAI_API_KEY", "")
	t.Setenv("OPENAI_BASE_URL", "")
	t.Setenv("OPENAI_MODEL", "")
	for _, mode := range []string{"real", ""} {
		t.Setenv("DEV_AGENT_PROVIDER", mode)
		if err := cli([]string{"resume", "-session", a.Store.Path, "-materials", "does-not-exist"}); err != nil {
			t.Fatal(err)
		}
	}
}
func TestCLIModeMismatchBeforeWork(t *testing.T) {
	for _, saved := range []string{"real", "mock", ""} {
		t.Run("saved_"+saved, func(t *testing.T) {
			a, s := setup(t, Mock{})
			s.ProviderMode = saved
			if err := a.Store.Save(s); err != nil {
				t.Fatal(err)
			}
			a.Store.Close()
			requested := ""
			if saved == "mock" {
				requested = "real"
			}
			t.Setenv("DEV_AGENT_PROVIDER", requested)
			t.Setenv("OPENAI_API_KEY", "")
			err := cli([]string{"resume", "-session", a.Store.Path, "-materials", "does-not-exist"})
			if err == nil || (!strings.Contains(err.Error(), "mode mismatch") && !strings.Contains(err.Error(), "invalid providerMode")) {
				t.Fatalf("expected mode rejection before credentials or tools: %v", err)
			}
			check, openErr := OpenStore(a.Store.Path)
			if openErr != nil {
				t.Fatal(openErr)
			}
			defer check.Close()
			after, loadErr := check.Load()
			if loadErr != nil {
				t.Fatal(loadErr)
			}
			if after.Used != 0 || len(after.Messages) != 2 || len(after.Evidence) != 0 {
				t.Fatal("mismatch performed work")
			}
		})
	}
}
