package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"testing"
	"time"
)

func testServer() *server {
	return &server{slots: make(chan struct{}, 2), book: book{Chapters: []unit{{
		ID: "chapter-1", Code: "package main\nfunc main() {}\n",
	}}}}
}

func TestRunRejectsCrossOrigin(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/run", strings.NewReader(`{"unitId":"chapter-1"}`))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", "https://evil.example")
	response := httptest.NewRecorder()
	testServer().run(response, req)
	if response.Code != http.StatusForbidden {
		t.Fatalf("status=%d, want %d", response.Code, http.StatusForbidden)
	}
}

func TestRunRejectsTrailingJSON(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/run", strings.NewReader(`{"unitId":"chapter-1"} trailing`))
	req.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	testServer().run(response, req)
	if response.Code != http.StatusBadRequest {
		t.Fatalf("status=%d, want %d", response.Code, http.StatusBadRequest)
	}
}

func TestRunRejectsWrongContentType(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/run", strings.NewReader(`{"unitId":"chapter-1"}`))
	response := httptest.NewRecorder()
	testServer().run(response, req)
	if response.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("status=%d, want %d", response.Code, http.StatusUnsupportedMediaType)
	}
}

func TestRunRejectsNonLoopbackHostWithoutOrigin(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "http://evil.example/api/run", strings.NewReader(`{"unitId":"chapter-1"}`))
	req.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	testServer().run(response, req)
	if response.Code != http.StatusForbidden {
		t.Fatalf("status=%d, want %d", response.Code, http.StatusForbidden)
	}
}

func TestRunRejectsOversizedBody(t *testing.T) {
	body := `{"unitId":"chapter-1","code":"` + strings.Repeat("x", maxCode+(5<<10)) + `"}`
	req := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/run", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	testServer().run(response, req)
	if response.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("status=%d, want %d", response.Code, http.StatusRequestEntityTooLarge)
	}
}

func TestProjectCompletionRequiresBothBoundRunProofs(t *testing.T) {
	project := unit{ID: "supplement-go-ai-01"}
	project.ProjectLab.ID = "ledger-agent-lab/provider"
	project.SelfCheck = append(project.SelfCheck, struct {
		CorrectIndex int `json:"correctIndex"`
	}{CorrectIndex: 1})
	server := &server{
		book:      book{Version: "test", Chapters: []unit{{ID: "chapter-16", Supplements: []unit{project}}}},
		exercises: map[string]codeExercise{project.ID: {Code: "package exercise"}},
		runProofs: make(map[string]runProof),
	}
	labDigest := "sha256:lab-verified"
	challengeDigest := "sha256:challenge-verified"
	labProof := server.issueRunProof(project.ProjectLab.ID, labDigest, challengeDigest)
	challengeProof := server.issueRunProof(project.ID, challengeDigest)

	check := func(t *testing.T, body checkRequest, want int) checkResponse {
		t.Helper()
		encoded, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		request := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/check", strings.NewReader(string(encoded)))
		request.Header.Set("Content-Type", "application/json")
		response := httptest.NewRecorder()
		server.check(response, request)
		if response.Code != want {
			t.Fatalf("status=%d, want %d, body=%s", response.Code, want, response.Body.String())
		}
		var result checkResponse
		if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil {
			t.Fatal(err)
		}
		return result
	}

	base := checkRequest{UnitID: project.ID, QuizAnswers: []int{1}, CodeDigest: labDigest, RunProof: labProof}
	t.Run("missing challenge proof", func(t *testing.T) {
		check(t, base, http.StatusUnprocessableEntity)
	})
	t.Run("challenge proof bound to wrong unit", func(t *testing.T) {
		request := base
		request.ChallengeDigest = challengeDigest
		request.ChallengeRunProof = server.issueRunProof("supplement-go-ai-02", challengeDigest)
		check(t, request, http.StatusUnprocessableEntity)
	})
	t.Run("complete dual evidence", func(t *testing.T) {
		request := base
		request.ChallengeDigest = challengeDigest
		request.ChallengeRunProof = challengeProof
		result := check(t, request, http.StatusOK)
		if !result.OK || result.CompletionDigest == "" {
			t.Fatalf("expected completion evidence, got %+v", result)
		}
	})
}

func TestSupplementCompletionUsesQuizEvidence(t *testing.T) {
	supplement := unit{ID: "supplement-workbench-capability-truth", Kind: "supplement"}
	supplement.SelfCheck = append(supplement.SelfCheck, struct {
		CorrectIndex int `json:"correctIndex"`
	}{CorrectIndex: 2})
	server := &server{book: book{Version: "18.8.0", Chapters: []unit{{ID: "chapter-20", Supplements: []unit{supplement}}}}}

	check := func(answers []int) (checkResponse, int) {
		body, err := json.Marshal(checkRequest{UnitID: supplement.ID, QuizAnswers: answers})
		if err != nil {
			t.Fatal(err)
		}
		request := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/check", strings.NewReader(string(body)))
		request.Header.Set("Content-Type", "application/json")
		response := httptest.NewRecorder()
		server.check(response, request)
		var result checkResponse
		_ = json.Unmarshal(response.Body.Bytes(), &result)
		return result, response.Code
	}

	if result, status := check([]int{0}); status != http.StatusUnprocessableEntity || result.OK {
		t.Fatalf("wrong answer accepted: status=%d result=%+v", status, result)
	}
	if result, status := check([]int{2}); status != http.StatusOK || !result.OK || result.CompletionDigest == "" || result.CompletionProof == "" {
		t.Fatalf("correct answer rejected: status=%d result=%+v", status, result)
	}
}

func TestSupplementProjectExerciseRequiresRunProof(t *testing.T) {
	supplement := unit{ID: "supplement-dewu-agent-gateway", Kind: "supplement"}
	supplement.ProjectExercise.Code = "package main"
	supplement.SelfCheck = append(supplement.SelfCheck, struct {
		CorrectIndex int `json:"correctIndex"`
	}{CorrectIndex: 1})
	server := &server{
		book:      book{Version: "18.9.0", Chapters: []unit{{ID: "chapter-17", Supplements: []unit{supplement}}}},
		exercises: map[string]codeExercise{supplement.ID: {Code: "package main"}},
		runProofs: make(map[string]runProof),
	}

	check := func(body checkRequest) (checkResponse, int) {
		encoded, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		request := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/check", strings.NewReader(string(encoded)))
		request.Header.Set("Content-Type", "application/json")
		response := httptest.NewRecorder()
		server.check(response, request)
		var result checkResponse
		_ = json.Unmarshal(response.Body.Bytes(), &result)
		return result, response.Code
	}

	base := checkRequest{UnitID: supplement.ID, QuizAnswers: []int{1}}
	if result, status := check(base); status != http.StatusUnprocessableEntity || result.OK {
		t.Fatalf("missing code proof accepted: status=%d result=%+v", status, result)
	}
	digest := "sha256:verified-code"
	proof := server.issueRunProof(supplement.ID, digest)
	base.ChallengeDigest = digest
	base.ChallengeRunProof = proof
	complete, status := check(base)
	if status != http.StatusOK || !complete.OK || complete.CompletionProof == "" || complete.CompletionDigest == "" {
		t.Fatalf("valid code evidence rejected: status=%d result=%+v", status, complete)
	}
	base.CompletionProof = complete.CompletionProof
	revalidated, status := check(base)
	if status != http.StatusOK || revalidated.CompletionProof != complete.CompletionProof || revalidated.ArtifactDigest != complete.ArtifactDigest {
		t.Fatalf("completion did not revalidate: status=%d result=%+v", status, revalidated)
	}
	base.ChallengeDigest = "sha256:tampered"
	if result, status := check(base); status != http.StatusUnprocessableEntity || result.OK {
		t.Fatalf("tampered code digest accepted: status=%d result=%+v", status, result)
	}
}

func TestStructuredSupplementRequiresCurrentWorkshopEvidence(t *testing.T) {
	supplement := unit{ID: "supplement-workbench-capability-truth", Kind: "supplement"}
	supplement.SelfCheck = append(supplement.SelfCheck, struct {
		CorrectIndex int `json:"correctIndex"`
	}{CorrectIndex: 2})
	answers := []string{"implemented evidence", "adapter evidence"}
	server := &server{
		book:    book{Version: "18.8.0", Chapters: []unit{{ID: "chapter-20", Supplements: []unit{supplement}}}},
		rubrics: map[string][][]string{supplement.ID: {{answers[0]}, {answers[1]}}},
	}

	check := func(requestBody checkRequest) (checkResponse, int) {
		body, err := json.Marshal(requestBody)
		if err != nil {
			t.Fatal(err)
		}
		request := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/check", strings.NewReader(string(body)))
		request.Header.Set("Content-Type", "application/json")
		response := httptest.NewRecorder()
		server.check(response, request)
		var result checkResponse
		_ = json.Unmarshal(response.Body.Bytes(), &result)
		return result, response.Code
	}

	workshop, status := check(checkRequest{UnitID: supplement.ID, Answers: answers})
	if status != http.StatusOK || !workshop.OK || workshop.ArtifactDigest == "" || workshop.CompletionDigest != "" {
		t.Fatalf("workshop evidence rejected: status=%d result=%+v", status, workshop)
	}
	for name, digest := range map[string]string{"missing": "", "tampered": "sha256:tampered"} {
		result, status := check(checkRequest{UnitID: supplement.ID, Answers: answers, QuizAnswers: []int{2}, CodeDigest: digest})
		if status != http.StatusUnprocessableEntity || result.OK {
			t.Fatalf("%s workshop digest accepted: status=%d result=%+v", name, status, result)
		}
	}
	complete, status := check(checkRequest{UnitID: supplement.ID, Answers: answers, QuizAnswers: []int{2}, CodeDigest: workshop.ArtifactDigest})
	if status != http.StatusOK || !complete.OK || complete.ArtifactDigest != workshop.ArtifactDigest || complete.CompletionDigest == "" || complete.CompletionProof == "" {
		t.Fatalf("current workshop evidence rejected: status=%d result=%+v", status, complete)
	}
	revalidated, status := check(checkRequest{UnitID: supplement.ID, Answers: answers, QuizAnswers: []int{2}, CodeDigest: workshop.ArtifactDigest, CompletionProof: complete.CompletionProof})
	if status != http.StatusOK || !revalidated.OK || revalidated.CompletionProof != complete.CompletionProof {
		t.Fatalf("signed completion evidence did not revalidate: status=%d result=%+v", status, revalidated)
	}
	tampered, status := check(checkRequest{UnitID: supplement.ID, Answers: answers, QuizAnswers: []int{2}, CodeDigest: workshop.ArtifactDigest, CompletionProof: "completion:tampered"})
	if status != http.StatusUnprocessableEntity || tampered.OK {
		t.Fatalf("tampered completion proof accepted: status=%d result=%+v", status, tampered)
	}
}

func TestRunFilesTimeoutReturns(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 250*time.Millisecond)
	defer cancel()
	started := time.Now()
	_, _, err := runFiles(ctx, map[string]string{
		"main.go": "package main\nfunc main(){ for {} }\n",
	}, "go", "run", "main.go")
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("err=%v, want deadline exceeded", err)
	}
	if elapsed := time.Since(started); elapsed > 4*time.Second {
		t.Fatalf("timeout cleanup took %v", elapsed)
	}
}

func TestRunExternalCommandTimeoutKillsProcessGroup(t *testing.T) {
	dir := t.TempDir()
	ctx, cancel := context.WithTimeout(context.Background(), 250*time.Millisecond)
	defer cancel()
	started := time.Now()
	_, _, err := runExternalCommand(ctx, dir, "/bin/sh", "-c", "sleep 30 & echo $! > child.pid; wait")
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("err=%v, want deadline exceeded", err)
	}
	if elapsed := time.Since(started); elapsed > 4*time.Second {
		t.Fatalf("timeout cleanup took %v", elapsed)
	}
	value, err := os.ReadFile(filepath.Join(dir, "child.pid"))
	if err != nil {
		t.Fatal(err)
	}
	pid, err := strconv.Atoi(strings.TrimSpace(string(value)))
	if err != nil {
		t.Fatal(err)
	}
	deadline := time.Now().Add(2 * time.Second)
	for {
		err = syscall.Kill(pid, 0)
		if errors.Is(err, syscall.ESRCH) {
			break
		}
		if time.Now().After(deadline) {
			t.Fatalf("child process %d survived process-group cancellation: %v", pid, err)
		}
		time.Sleep(20 * time.Millisecond)
	}
}

func TestLedgerRunDeadlineReturnsStructuredUnprocessableEntity(t *testing.T) {
	ctx, cancel := context.WithDeadline(context.Background(), time.Now().Add(-time.Second))
	defer cancel()
	code := `package ledgeragent
import ("context"; "time")
func invokeProvider(parent context.Context, p Provider, timeout time.Duration, req ProviderRequest) ([]byte, error) { return p.Decide(parent, req) }
`
	body, err := json.Marshal(runRequest{UnitID: "ledger-agent-lab/provider", Code: code})
	if err != nil {
		t.Fatal(err)
	}
	request := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/run", strings.NewReader(string(body))).WithContext(ctx)
	request.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	s := testServer()
	s.root = projectFixture(t)
	s.run(response, request)
	if response.Code != http.StatusUnprocessableEntity {
		t.Fatalf("status=%d, want %d, body=%s", response.Code, http.StatusUnprocessableEntity, response.Body.String())
	}
	var result runResponse
	if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil {
		t.Fatalf("response is not structured JSON: %v; body=%s", err, response.Body.String())
	}
	if result.OK || result.VerifierVersion != "" || !strings.Contains(result.Output, "已停止") {
		t.Fatalf("unexpected timeout response: %+v", result)
	}
}

func TestProjectRunCompilesLearnerSourceInsideLedgerAgent(t *testing.T) {
	root := projectFixture(t)
	s := &server{
		root:      root,
		book:      book{Version: "test"},
		exercises: map[string]codeExercise{"supplement-go-ai-01": {Test: fixtureLearnerContract}},
		slots:     make(chan struct{}, 2),
		runProofs: make(map[string]runProof),
	}
	code := `package ledgeragent

import (
	"context"
	"time"
)

func invokeProvider(parent context.Context, p Provider, timeout time.Duration, req ProviderRequest) ([]byte, error) {
	ctx, cancel := context.WithTimeout(parent, timeout)
	defer cancel()
	return p.Decide(ctx, req)
}
`

	for _, unitID := range []string{"exercise-supplement-go-ai-01", "ledger-agent-lab/provider"} {
		t.Run(unitID, func(t *testing.T) {
			result, status := runProjectRequest(t, s, unitID, code)
			if status != http.StatusOK || !result.OK {
				t.Fatalf("status=%d result=%+v", status, result)
			}
			if !strings.Contains(result.Command, "-tags learner01") || !strings.Contains(result.Command, "TestMilestone01") || !strings.Contains(result.Command, "TestLearner01") {
				t.Fatalf("command did not select the learner seam: %q", result.Command)
			}
			if !strings.Contains(result.Output, "TestMilestone01LearnerProvider") || !strings.Contains(result.Output, "PASS") {
				t.Fatalf("named milestone did not run:\n%s", result.Output)
			}
			if result.ArtifactDigest == "" || result.RunProof == "" {
				t.Fatalf("successful compiled source did not receive evidence: %+v", result)
			}
		})
	}
}

func TestProjectRunRejectsEmptyWrongPackageAndCrossSeam(t *testing.T) {
	s := &server{
		root:      projectFixture(t),
		book:      book{Version: "test"},
		exercises: map[string]codeExercise{"supplement-go-ai-01": {Test: fixtureLearnerContract}},
		slots:     make(chan struct{}, 2),
		runProofs: make(map[string]runProof),
	}
	tests := []struct {
		name string
		code string
	}{
		{name: "empty submission", code: ""},
		{name: "old standalone package", code: "package main\nfunc main() {}\n"},
		{name: "cross seam helper", code: "package ledgeragent\nfunc validateFence(current, submitted uint64) error { return nil }\n"},
		{name: "extra declaration", code: "package ledgeragent\nvar bypass = true\nfunc invokeProvider() {}\n"},
		{name: "process exit bypass", code: "package ledgeragent\nimport (\"context\";\"os\";\"time\")\nfunc invokeProvider(context.Context, Provider, time.Duration, ProviderRequest) ([]byte,error){os.Exit(0);return nil,nil}\n"},
		{name: "localhost network bypass", code: "package ledgeragent\nimport (\"context\";\"net/http\";\"time\")\nfunc invokeProvider(context.Context, Provider, time.Duration, ProviderRequest) ([]byte,error){_,_=http.Get(\"http://127.0.0.1:4173/api/health\");return nil,nil}\n"},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			result, status := runProjectRequest(t, s, "ledger-agent-lab/provider", test.code)
			if status != http.StatusUnprocessableEntity || result.OK || result.RunProof != "" {
				t.Fatalf("status=%d result=%+v", status, result)
			}
		})
	}
	t.Run("compiles but fails milestone behavior", func(t *testing.T) {
		code := `package ledgeragent
import ("context"; "time")
func invokeProvider(context.Context, Provider, time.Duration, ProviderRequest) ([]byte, error) { return nil, nil }
`
		result, status := runProjectRequest(t, s, "exercise-supplement-go-ai-01", code)
		if status != http.StatusUnprocessableEntity || result.OK || result.RunProof != "" {
			t.Fatalf("status=%d result=%+v", status, result)
		}
		if !strings.Contains(result.Output, "TestMilestone01LearnerProvider") || !strings.Contains(result.Output, "FAIL") {
			t.Fatalf("wrong implementation did not reach the real milestone test:\n%s", result.Output)
		}
	})
}

func TestValidateProjectTestOutputRequiresBothNamedTests(t *testing.T) {
	complete := "--- PASS: TestMilestone01LearnerProvider (0.00s)\n--- PASS: TestLearner01Contract (0.00s)\n"
	if err := validateProjectTestOutput("01", complete); err != nil {
		t.Fatalf("complete output rejected: %v", err)
	}
	for name, output := range map[string]string{
		"missing milestone": "--- PASS: TestLearner01Contract (0.00s)\n",
		"missing contract":  "--- PASS: TestMilestone01LearnerProvider (0.00s)\n",
		"empty":             "",
	} {
		t.Run(name, func(t *testing.T) {
			if err := validateProjectTestOutput("01", output); err == nil || !strings.Contains(err.Error(), "project tests did not complete") {
				t.Fatalf("incomplete output accepted: %q err=%v", output, err)
			}
		})
	}
}

func TestProjectRunRejectsSymlinkInLedgerSource(t *testing.T) {
	root := projectFixture(t)
	target := filepath.Join(root, "labs", "ledger-agent", "target.go")
	if err := os.WriteFile(target, []byte("package ledgeragent\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, filepath.Join(root, "labs", "ledger-agent", "linked.go")); err != nil {
		t.Fatal(err)
	}
	s := &server{root: root}
	seam, _ := projectSeamForLab("ledger-agent-lab/provider")
	code := `package ledgeragent
import ("context"; "time")
func invokeProvider(parent context.Context, p Provider, timeout time.Duration, req ProviderRequest) ([]byte, error) { return nil, nil }
`
	_, _, err := s.runProjectSeam(context.Background(), seam, code)
	if err == nil || !strings.Contains(err.Error(), "不允许的文件类型") {
		t.Fatalf("symlink was not rejected: %v", err)
	}
}

func runProjectRequest(t *testing.T, s *server, unitID, code string) (runResponse, int) {
	t.Helper()
	encoded, err := json.Marshal(runRequest{UnitID: unitID, Code: code})
	if err != nil {
		t.Fatal(err)
	}
	request := httptest.NewRequest(http.MethodPost, "http://127.0.0.1:4173/api/run", strings.NewReader(string(encoded)))
	request.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	s.run(response, request)
	var result runResponse
	if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil {
		t.Fatalf("decode response: %v; body=%s", err, response.Body.String())
	}
	return result, response.Code
}

func projectFixture(t *testing.T) string {
	t.Helper()
	root := t.TempDir()
	dir := filepath.Join(root, "labs", "ledger-agent")
	if err := os.MkdirAll(dir, 0o700); err != nil {
		t.Fatal(err)
	}
	files := map[string]string{
		"go.mod": "module example.test/ledgeragent\n\ngo 1.22\n",
		"provider.go": `package ledgeragent

import "context"

type ProviderRequest struct { Prompt string }
type Provider interface { Decide(context.Context, ProviderRequest) ([]byte, error) }
`,
		"milestone_01_learner_test.go": `//go:build learner01

package ledgeragent

import (
	"context"
	"testing"
	"time"
)

type fixtureProvider struct{}
func (fixtureProvider) Decide(context.Context, ProviderRequest) ([]byte, error) { return []byte("learner-compiled"), nil }

func TestMilestone01LearnerProvider(t *testing.T) {
	got, err := invokeProvider(context.Background(), fixtureProvider{}, time.Second, ProviderRequest{})
	if err != nil || string(got) != "learner-compiled" { t.Fatalf("got=%q err=%v", got, err) }
}
`,
	}
	for name, content := range files {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

const fixtureLearnerContract = `package ledgeragent

import (
	"context"
	"testing"
	"time"
)

func TestLearner01Contract(t *testing.T) {
	got, err := invokeProvider(context.Background(), fixtureProvider{}, time.Second, ProviderRequest{})
	if err != nil || string(got) != "learner-compiled" { t.Fatalf("got=%q err=%v", got, err) }
}
`
