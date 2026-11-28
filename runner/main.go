package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"go/ast"
	"go/format"
	"go/parser"
	"go/token"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

const maxOutput = 32 << 10
const maxCode = 64 << 10

type unit struct {
	ID          string `json:"id"`
	Kind        string `json:"kind"`
	Code        string `json:"code"`
	Goal        string `json:"goal"`
	Task        string `json:"task"`
	Accept      string `json:"accept"`
	Supplements []unit `json:"supplements"`
	SelfCheck   []struct {
		CorrectIndex int `json:"correctIndex"`
	} `json:"selfCheck"`
	ProjectLab struct {
		ID string `json:"id"`
	} `json:"projectLab"`
	ProjectExercise struct {
		Code string `json:"code"`
	} `json:"projectExercise"`
}

type book struct {
	Version  string `json:"version"`
	Chapters []unit `json:"chapters"`
}

type runRequest struct {
	UnitID string `json:"unitId"`
	Code   string `json:"code"`
}

type runResponse struct {
	OK              bool   `json:"ok"`
	Command         string `json:"command"`
	Output          string `json:"output"`
	Duration        int64  `json:"durationMs"`
	ArtifactDigest  string `json:"artifactDigest,omitempty"`
	RunProof        string `json:"runProof,omitempty"`
	VerifierVersion string `json:"verifierVersion"`
}

type checkRequest struct {
	UnitID            string   `json:"unitId"`
	Answers           []string `json:"answers"`
	QuizAnswers       []int    `json:"quizAnswers,omitempty"`
	CodeDigest        string   `json:"codeDigest,omitempty"`
	RunProof          string   `json:"runProof,omitempty"`
	ChallengeDigest   string   `json:"challengeDigest,omitempty"`
	ChallengeRunProof string   `json:"challengeRunProof,omitempty"`
	CompletionProof   string   `json:"completionProof,omitempty"`
}

type checkResponse struct {
	OK               bool   `json:"ok"`
	Message          string `json:"message"`
	ArtifactDigest   string `json:"artifactDigest,omitempty"`
	CompletionDigest string `json:"completionDigest,omitempty"`
	CompletionProof  string `json:"completionProof,omitempty"`
	VerifierVersion  string `json:"verifierVersion"`
}

type codeExercise struct {
	Code string `json:"code"`
	Test string `json:"test"`
	Race bool   `json:"race"`
}

type projectSeam struct {
	Number   string
	UnitID   string
	LabName  string
	Function string
	Inputs   []string
	Outputs  []string
}

var projectSeams = []projectSeam{
	{Number: "01", LabName: "provider", Function: "invokeProvider", Inputs: []string{"context.Context", "Provider", "time.Duration", "ProviderRequest"}, Outputs: []string{"[]byte", "error"}},
	{Number: "02", LabName: "decision", Function: "decodeDecisionStrict", Inputs: []string{"[]byte"}, Outputs: []string{"Decision", "error"}},
	{Number: "03", LabName: "run", Function: "idempotencyIdentity", Inputs: []string{"CreateRunRequest"}, Outputs: []string{"string", "string", "error"}},
	{Number: "04", LabName: "tool", Function: "validateToolPath", Inputs: []string{"string"}, Outputs: []string{"error"}},
	{Number: "05", LabName: "worker", Function: "validateFence", Inputs: []string{"time.Time", "*record", "Lease"}, Outputs: []string{"error"}},
	{Number: "06", LabName: "events", Function: "copyEventsAfter", Inputs: []string{"[]Event", "int64"}, Outputs: []string{"[]Event"}},
	{Number: "07", LabName: "eval", Function: "AssessEval", Inputs: []string{"EvidenceVersions", "EvalPolicy", "[]EvalResult"}, Outputs: []string{"EvalReport"}},
	{Number: "08", LabName: "all", Function: "reserveWorkerSlot", Inputs: []string{"chan struct{}"}, Outputs: []string{"bool"}},
	{Number: "09", UnitID: "supplement-workbench-revocable-context", LabName: "memory", Function: "evaluateContext", Inputs: []string{"[]MemoryRecord", "string", "ContextBundle", "string", "int64"}, Outputs: []string{"ContextDecision"}},
}

type server struct {
	root          string
	book          book
	exercises     map[string]codeExercise
	rubrics       map[string][][]string
	slots         chan struct{}
	proofMu       sync.Mutex
	runProofs     map[string]runProof
	completionKey []byte
}

type runProof struct {
	UnitID    string
	Digest    string
	Binding   string
	ExpiresAt time.Time
}

type cappedBuffer struct {
	buffer bytes.Buffer
	limit  int
}

func (w *cappedBuffer) Write(value []byte) (int, error) {
	original := len(value)
	remaining := w.limit - w.buffer.Len()
	if remaining > 0 {
		if len(value) > remaining {
			value = value[:remaining]
		}
		_, _ = w.buffer.Write(value)
	}
	return original, nil
}

func (w *cappedBuffer) String() string { return w.buffer.String() }

func main() {
	root, err := filepath.Abs(".")
	if err != nil {
		log.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(root, "interactive")); errors.Is(err, os.ErrNotExist) {
		root = filepath.Dir(root)
	}
	data, err := os.ReadFile(filepath.Join(root, "interactive", "data", "book.json"))
	if err != nil {
		log.Fatal(err)
	}
	var content book
	if err := json.Unmarshal(data, &content); err != nil {
		log.Fatal(err)
	}
	exerciseData, err := os.ReadFile(filepath.Join(root, "runner", "exercises.json"))
	if err != nil {
		log.Fatal(err)
	}
	exercises := make(map[string]codeExercise)
	if err := json.Unmarshal(exerciseData, &exercises); err != nil {
		log.Fatal(err)
	}
	rubricData, err := os.ReadFile(filepath.Join(root, "runner", "rubrics.json"))
	if err != nil {
		log.Fatal(err)
	}
	rubrics := make(map[string][][]string)
	if err := json.Unmarshal(rubricData, &rubrics); err != nil {
		log.Fatal(err)
	}

	s := &server{root: root, book: content, exercises: exercises, rubrics: rubrics, slots: make(chan struct{}, 2), runProofs: make(map[string]runProof)}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok", "version": content.Version, "root": root})
	})
	mux.HandleFunc("POST /api/run", s.run)
	mux.HandleFunc("POST /api/check", s.check)
	mux.Handle("/", noCache(http.FileServer(http.Dir(filepath.Join(root, "interactive")))))
	address := os.Getenv("MANGA_GO_ADDR")
	if address == "" {
		address = "127.0.0.1:4173"
	}
	log.Printf("DeepSeek Harness: http://%s/", address)
	httpServer := &http.Server{
		Addr:              address,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      75 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Fatal(httpServer.ListenAndServe())
}

func (s *server) check(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "请从本机预览页面提交练习")
		return
	}
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		writeError(w, http.StatusUnsupportedMediaType, "只接受 JSON 请求")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
	var request checkRequest
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&request); err != nil {
		writeError(w, http.StatusBadRequest, "提交的答案格式不正确，请重新提交")
		return
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(w, http.StatusBadRequest, "请求只能包含一个 JSON 对象")
		return
	}
	item, ok := s.find(request.UnitID)
	if !ok {
		writeError(w, http.StatusNotFound, "找不到这节练习，请刷新页面")
		return
	}
	if item.ProjectLab.ID != "" {
		quizOK := len(request.QuizAnswers) == len(item.SelfCheck)
		for index, quiz := range item.SelfCheck {
			if !quizOK || request.QuizAnswers[index] != quiz.CorrectIndex {
				quizOK = false
				break
			}
		}
		_, hasChallenge := s.exercises[request.UnitID]
		challengeOK := hasChallenge && s.validRunProof(request.ChallengeRunProof, request.UnitID, request.ChallengeDigest)
		labOK := s.validBoundRunProof(request.RunProof, item.ProjectLab.ID, request.CodeDigest, request.ChallengeDigest)
		if !quizOK || !challengeOK || !labOK {
			writeError(w, http.StatusUnprocessableEntity, "答案、代码测试或项目测试未通过，请检查后重试")
			return
		}
		quizJSON, _ := json.Marshal(request.QuizAnswers)
		digest := sha256.Sum256([]byte(s.book.Version + "\x00" + request.UnitID + "\x00" + string(quizJSON) + "\x00" + request.ChallengeDigest + "\x00" + request.CodeDigest))
		response := checkResponse{OK: true, Message: "答案、代码和项目测试都已通过。", ArtifactDigest: request.CodeDigest, CompletionDigest: fmt.Sprintf("sha256:%x", digest), VerifierVersion: s.book.Version}
		_ = json.NewEncoder(w).Encode(response)
		return
	}
	if item.Kind == "supplement" {
		if strings.HasPrefix(request.UnitID, "supplement-sql-") {
			rubric, structured := s.rubrics[request.UnitID]
			if !structured || len(request.Answers) != len(rubric) {
				writeError(w, http.StatusUnprocessableEntity, "SQL 填空数量不对，请刷新页面")
				return
			}
			for index, decision := range rubric {
				if len(decision) == 0 || !strings.EqualFold(strings.TrimSpace(request.Answers[index]), decision[0]) {
					writeError(w, http.StatusUnprocessableEntity, "还有 SQL 填空不正确，请对照示例再检查")
					return
				}
			}
			if request.QuizAnswers != nil && len(request.QuizAnswers) != 0 {
				writeError(w, http.StatusUnprocessableEntity, "这页只需提交 SQL 填空")
				return
			}
			normalized := make([]string, len(request.Answers))
			for index, answer := range request.Answers {
				normalized[index] = strings.ToLower(strings.TrimSpace(answer))
			}
			artifact := sha256.Sum256([]byte(s.book.Version + "\x00" + request.UnitID + "\x00" + strings.Join(normalized, "\x00")))
			artifactDigest := fmt.Sprintf("sha256:%x", artifact)
			response := checkResponse{OK: true, Message: fmt.Sprintf("%d 处 SQL 填空都正确。", len(rubric)), ArtifactDigest: artifactDigest, VerifierVersion: s.book.Version}
			if request.QuizAnswers != nil {
				completion := sha256.Sum256([]byte(artifactDigest + "\x00[]\x00" + request.CodeDigest))
				response.CompletionDigest = fmt.Sprintf("sha256:%x", completion)
				response.CompletionProof = s.signCompletion(request.UnitID, response.CompletionDigest)
				if response.CompletionProof == "" {
					writeError(w, http.StatusInternalServerError, "暂时无法保存完成记录，请重试")
					return
				}
			}
			_ = json.NewEncoder(w).Encode(response)
			return
		}
		artifactDigest := ""
		if rubric, structured := s.rubrics[request.UnitID]; structured {
			answersOK := len(request.Answers) == len(rubric)
			for index, decision := range rubric {
				if !answersOK || request.Answers[index] != decision[0] {
					answersOK = false
					break
				}
			}
			if !answersOK {
				writeError(w, http.StatusUnprocessableEntity, "有选项与项目代码不符，请重新检查")
				return
			}
			normalized := make([]string, len(request.Answers))
			for index, answer := range request.Answers {
				normalized[index] = strings.ToLower(strings.Join(strings.Fields(answer), " "))
			}
			artifact := sha256.Sum256([]byte(s.book.Version + "\x00" + request.UnitID + "\x00" + strings.Join(normalized, "\x00")))
			artifactDigest = fmt.Sprintf("sha256:%x", artifact)
			if request.QuizAnswers == nil {
				_ = json.NewEncoder(w).Encode(checkResponse{OK: true, Message: "五项检查都与当前项目一致。", ArtifactDigest: artifactDigest, VerifierVersion: s.book.Version})
				return
			}
			if request.CodeDigest != artifactDigest {
				writeError(w, http.StatusUnprocessableEntity, "这次检查记录已过期，请重新提交")
				return
			}
		}
		quizOK := len(request.QuizAnswers) == len(item.SelfCheck) && len(item.SelfCheck) > 0
		for index, quiz := range item.SelfCheck {
			if !quizOK || request.QuizAnswers[index] != quiz.CorrectIndex {
				quizOK = false
				break
			}
		}
		if !quizOK {
			writeError(w, http.StatusUnprocessableEntity, "还有题目没答对，请检查答案")
			return
		}
		quizJSON, _ := json.Marshal(request.QuizAnswers)
		challengeDigest := ""
		if item.ProjectExercise.Code != "" {
			_, hasChallenge := s.exercises[request.UnitID]
			if !hasChallenge || !s.validRunProof(request.ChallengeRunProof, request.UnitID, request.ChallengeDigest) {
				writeError(w, http.StatusUnprocessableEntity, "代码测试结果已过期，请重新运行测试")
				return
			}
			challengeDigest = request.ChallengeDigest
		}
		if artifactDigest == "" {
			artifact := sha256.Sum256([]byte(s.book.Version + "\x00" + request.UnitID + "\x00" + string(quizJSON) + "\x00" + challengeDigest))
			artifactDigest = fmt.Sprintf("sha256:%x", artifact)
		}
		completion := sha256.Sum256([]byte(artifactDigest + "\x00" + challengeDigest + "\x00supplement"))
		completionDigest := fmt.Sprintf("sha256:%x", completion)
		completionProof := request.CompletionProof
		if completionProof == "" {
			completionProof = s.signCompletion(request.UnitID, completionDigest)
		} else if !s.validCompletionProof(completionProof, request.UnitID, completionDigest) {
			writeError(w, http.StatusUnprocessableEntity, "完成记录已过期，请重新提交")
			return
		}
		if completionProof == "" {
			writeError(w, http.StatusInternalServerError, "暂时无法保存完成记录，请重试")
			return
		}
		_ = json.NewEncoder(w).Encode(checkResponse{OK: true, Message: "练习和答题都已通过。", ArtifactDigest: artifactDigest, CompletionDigest: completionDigest, CompletionProof: completionProof, VerifierVersion: s.book.Version})
		return
	}
	if !strings.HasPrefix(request.UnitID, "chapter-") {
		writeError(w, http.StatusNotFound, "找不到这节练习，请刷新页面")
		return
	}
	expected := []string{item.Goal, item.Task, item.Accept}
	passed := len(request.Answers) == len(expected)
	if rubric, structured := s.rubrics[request.UnitID]; structured {
		passed = len(request.Answers) == len(rubric)
		for index, decision := range rubric {
			if !passed {
				break
			}
			answer := request.Answers[index]
			expectedAnswer := decision[0]
			if request.UnitID == "chapter-32" {
				answer = strings.ToUpper(strings.TrimSpace(answer))
				expectedAnswer = strings.ToUpper(expectedAnswer)
			}
			if !passed || answer != expectedAnswer {
				passed = false
				break
			}
		}
	} else {
		for index := range expected {
			if !passed || request.Answers[index] != expected[index] {
				passed = false
				break
			}
		}
	}
	response := checkResponse{OK: passed, VerifierVersion: s.book.Version}
	status := http.StatusUnprocessableEntity
	if passed {
		status = http.StatusOK
		response.Message = "三步都选对了，完成记录已保存。"
		if request.UnitID == "chapter-32" {
			response.Message = fmt.Sprintf("%d 处 SQL 填空都正确。", len(request.Answers))
		}
		normalized := make([]string, len(request.Answers))
		for index, answer := range request.Answers {
			normalized[index] = strings.ToLower(strings.Join(strings.Fields(answer), " "))
		}
		digest := sha256.Sum256([]byte(s.book.Version + "\x00" + request.UnitID + "\x00" + strings.Join(normalized, "\x00")))
		response.ArtifactDigest = fmt.Sprintf("sha256:%x", digest)
		if request.QuizAnswers != nil {
			quizOK := len(request.QuizAnswers) == len(item.SelfCheck)
			for index, quiz := range item.SelfCheck {
				if !quizOK || request.QuizAnswers[index] != quiz.CorrectIndex {
					quizOK = false
					break
				}
			}
			if !quizOK {
				response.OK = false
				response.Message = "有题目没答对，请检查答案。"
				response.ArtifactDigest = ""
				w.WriteHeader(http.StatusUnprocessableEntity)
				_ = json.NewEncoder(w).Encode(response)
				return
			}
			if _, requiresCode := s.exercises[request.UnitID]; requiresCode {
				if !s.validRunProof(request.RunProof, request.UnitID, request.CodeDigest) {
					response.OK = false
					response.Message = "代码测试结果已过期，请重新运行测试。"
					response.ArtifactDigest = ""
					w.WriteHeader(http.StatusUnprocessableEntity)
					_ = json.NewEncoder(w).Encode(response)
					return
				}
			}
			quizJSON, _ := json.Marshal(request.QuizAnswers)
			completion := sha256.Sum256([]byte(response.ArtifactDigest + "\x00" + string(quizJSON) + "\x00" + request.CodeDigest))
			response.CompletionDigest = fmt.Sprintf("sha256:%x", completion)
		}
	} else {
		response.Message = "三步中还有选错的地方，请重新检查。"
		if request.UnitID == "chapter-32" {
			response.Message = "还有 SQL 填空不正确，请对照示例再检查。"
		}
	}
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(response)
}

func (s *server) signCompletion(unitID, digest string) string {
	s.proofMu.Lock()
	if len(s.completionKey) == 0 {
		s.completionKey = make([]byte, 32)
		if _, err := rand.Read(s.completionKey); err != nil {
			s.completionKey = nil
			s.proofMu.Unlock()
			return ""
		}
	}
	key := append([]byte(nil), s.completionKey...)
	s.proofMu.Unlock()

	mac := hmac.New(sha256.New, key)
	_, _ = mac.Write([]byte(s.book.Version + "\x00" + unitID + "\x00" + digest))
	return fmt.Sprintf("completion:%x", mac.Sum(nil))
}

func (s *server) validCompletionProof(proof, unitID, digest string) bool {
	expected := s.signCompletion(unitID, digest)
	return proof != "" && expected != "" && hmac.Equal([]byte(proof), []byte(expected))
}

func (s *server) run(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "请从本机预览页面运行代码")
		return
	}
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		writeError(w, http.StatusUnsupportedMediaType, "只接受 JSON 请求")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxCode+(4<<10))
	var request runRequest
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&request); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusRequestEntityTooLarge, "代码不能超过 64KB")
			return
		}
		writeError(w, http.StatusBadRequest, "请求格式不正确")
		return
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(w, http.StatusBadRequest, "请求只能包含一个 JSON 对象")
		return
	}
	if len(request.Code) > maxCode {
		writeError(w, http.StatusRequestEntityTooLarge, "代码不能超过 64KB")
		return
	}
	select {
	case s.slots <- struct{}{}:
		defer func() { <-s.slots }()
	default:
		writeError(w, http.StatusTooManyRequests, "已有代码正在运行，请稍后再试")
		return
	}

	timeout := 30 * time.Second
	if strings.HasPrefix(request.UnitID, "ledger-agent-lab/") {
		timeout = 60 * time.Second
	}
	ctx, cancel := context.WithTimeout(r.Context(), timeout)
	defer cancel()
	started := time.Now()
	command, output, err := s.execute(ctx, request.UnitID, request.Code)
	if errors.Is(ctx.Err(), context.DeadlineExceeded) {
		output = fmt.Sprintf("运行超过 %d 秒，已停止。", int(timeout.Seconds()))
	}
	if len(output) > maxOutput {
		output = output[:maxOutput] + "\n…输出过长，已截断"
	}
	status := http.StatusOK
	if err != nil {
		status = http.StatusUnprocessableEntity
	}
	w.WriteHeader(status)
	response := runResponse{OK: err == nil, Command: command, Output: output, Duration: time.Since(started).Milliseconds(), VerifierVersion: s.book.Version}
	if err == nil && (strings.HasPrefix(request.UnitID, "exercise-") || strings.HasPrefix(request.UnitID, "ledger-agent-lab/")) {
		digestInput := s.book.Version + "\x00" + request.UnitID + "\x00" + request.Code
		binding := ""
		if strings.HasPrefix(request.UnitID, "ledger-agent-lab/") {
			digestInput = s.book.Version + "\x00" + request.UnitID + "\x00" + request.Code + "\x00" + output
			if projectID, ok := s.projectForLab(request.UnitID); ok {
				challenge := sha256.Sum256([]byte(s.book.Version + "\x00exercise-" + projectID + "\x00" + request.Code))
				binding = fmt.Sprintf("sha256:%x", challenge)
			}
		}
		digest := sha256.Sum256([]byte(digestInput))
		response.ArtifactDigest = fmt.Sprintf("sha256:%x", digest)
		proofUnit := strings.TrimPrefix(request.UnitID, "exercise-")
		response.RunProof = s.issueRunProof(proofUnit, response.ArtifactDigest, binding)
	}
	_ = json.NewEncoder(w).Encode(response)
}

func (s *server) issueRunProof(unitID, digest string, binding ...string) string {
	value := make([]byte, 32)
	if _, err := rand.Read(value); err != nil {
		return ""
	}
	token := fmt.Sprintf("run:%x", value)
	s.proofMu.Lock()
	defer s.proofMu.Unlock()
	if s.runProofs == nil {
		s.runProofs = make(map[string]runProof)
	}
	now := time.Now()
	for key, proof := range s.runProofs {
		if now.After(proof.ExpiresAt) {
			delete(s.runProofs, key)
		}
	}
	linked := ""
	if len(binding) > 0 {
		linked = binding[0]
	}
	s.runProofs[token] = runProof{UnitID: unitID, Digest: digest, Binding: linked, ExpiresAt: time.Now().Add(30 * time.Minute)}
	return token
}

func (s *server) validBoundRunProof(token, unitID, digest, binding string) bool {
	if !s.validRunProof(token, unitID, digest) {
		return false
	}
	s.proofMu.Lock()
	defer s.proofMu.Unlock()
	return s.runProofs[token].Binding == binding && binding != ""
}

func (s *server) projectForLab(labID string) (string, bool) {
	for _, chapter := range s.book.Chapters {
		for _, supplement := range chapter.Supplements {
			if supplement.ProjectLab.ID == labID {
				return supplement.ID, true
			}
		}
	}
	return "", false
}

func (s *server) validRunProof(token, unitID, digest string) bool {
	if token == "" || digest == "" {
		return false
	}
	s.proofMu.Lock()
	defer s.proofMu.Unlock()
	proof, ok := s.runProofs[token]
	if ok && time.Now().After(proof.ExpiresAt) {
		delete(s.runProofs, token)
		ok = false
	}
	if !ok || proof.UnitID != unitID || proof.Digest != digest {
		return false
	}
	return true
}

func (s *server) execute(ctx context.Context, id, editedCode string) (string, string, error) {
	if chapterID, ok := strings.CutPrefix(id, "exercise-"); ok {
		if seam, project := projectSeamForUnit(chapterID); project {
			return s.runProjectSeam(ctx, seam, editedCode)
		}
		exercise, exists := s.exercises[chapterID]
		if !exists {
			return "", "找不到这节练习，请刷新页面。", errors.New("exercise missing")
		}
		if strings.TrimSpace(editedCode) == "" {
			editedCode = exercise.Code
		}
		args := []string{"test"}
		if exercise.Race {
			args = []string{"test", "-race"}
		}
		return runFiles(ctx, map[string]string{
			"go.mod":           "module manga-go-exercise\n\ngo 1.22\n",
			"exercise.go":      editedCode,
			"exercise_test.go": exercise.Test,
		}, "go", args...)
	}
	switch id {
	case "chapter-1", "chapter-3":
		item, ok := s.find(id)
		if !ok {
			return "", "找不到这节内容，请刷新页面。", errors.New("unit missing")
		}
		if strings.TrimSpace(editedCode) != "" {
			item.Code = editedCode
		}
		return runFiles(ctx, map[string]string{"main.go": item.Code}, "go", "run", "main.go")
	case "supplement-go-real-test-file":
		chapter, _ := s.find("chapter-1")
		test, _ := s.find(id)
		if strings.TrimSpace(editedCode) != "" {
			test.Code = editedCode
		}
		return runFiles(ctx, map[string]string{
			"go.mod":         "module manga-go-settle\n\ngo 1.22\n",
			"main.go":        chapter.Code,
			"settle_test.go": test.Code,
		}, "go", "test")
	case "harness-lab":
		return runExternalCommand(ctx, filepath.Join(s.root, "labs", "harness-lab"), "go", "test", "./...")
	default:
		if seam, ok := projectSeamForLab(id); ok {
			return s.runProjectSeam(ctx, seam, editedCode)
		}
		return "", "这段内容不能直接运行，请打开带运行按钮的代码。", errors.New("unit not allowed")
	}
}

func projectSeamForUnit(unitID string) (projectSeam, bool) {
	for _, seam := range projectSeams {
		if seam.UnitID == unitID {
			return seam, true
		}
	}
	prefix := "supplement-go-ai-"
	if !strings.HasPrefix(unitID, prefix) {
		return projectSeam{}, false
	}
	number := strings.TrimPrefix(unitID, prefix)
	for _, seam := range projectSeams {
		if seam.Number == number {
			return seam, true
		}
	}
	return projectSeam{}, false
}

func projectSeamForLab(labID string) (projectSeam, bool) {
	name, ok := strings.CutPrefix(labID, "ledger-agent-lab/")
	if !ok {
		return projectSeam{}, false
	}
	for _, seam := range projectSeams {
		if seam.LabName == name {
			return seam, true
		}
	}
	return projectSeam{}, false
}

func (s *server) runProjectSeam(ctx context.Context, seam projectSeam, source string) (string, string, error) {
	if strings.TrimSpace(source) == "" {
		return "source policy", "代码是空的。请先写出这节要求的函数。", errors.New("empty project source")
	}
	fileName := "seam_" + seam.Number + "_learner.go"
	if err := validateProjectSeamSource(fileName, source, seam); err != nil {
		return "source policy", err.Error(), err
	}

	sandboxRoot := "/private/var/tmp/manga-go-sandboxes"
	if err := os.MkdirAll(sandboxRoot, 0o700); err != nil {
		return "", err.Error(), err
	}
	dir, err := os.MkdirTemp(sandboxRoot, "ledger-agent-*")
	if err != nil {
		return "", err.Error(), err
	}
	defer os.RemoveAll(dir)
	if err := copyRegularTree(filepath.Join(s.root, "labs", "ledger-agent"), dir); err != nil {
		return "prepare ledger-agent", err.Error(), err
	}
	learnerFile, err := os.OpenFile(filepath.Join(dir, fileName), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	if err != nil {
		return "prepare ledger-agent", err.Error(), err
	}
	if _, err := learnerFile.WriteString(source); err != nil {
		_ = learnerFile.Close()
		return "prepare ledger-agent", err.Error(), err
	}
	if err := learnerFile.Close(); err != nil {
		return "prepare ledger-agent", err.Error(), err
	}
	projectID := seam.UnitID
	if projectID == "" {
		projectID = "supplement-go-ai-" + seam.Number
	}
	exercise, ok := s.exercises[projectID]
	if !ok || strings.TrimSpace(exercise.Test) == "" {
		return "prepare ledger-agent", "这节的项目测试文件缺失，暂时无法检查代码。", errors.New("project contract test missing")
	}
	contractFile := filepath.Join(dir, "seam_"+seam.Number+"_contract_test.go")
	if err := os.WriteFile(contractFile, []byte(exercise.Test), 0o600); err != nil {
		return "prepare ledger-agent", err.Error(), err
	}

	pattern := "^(TestMilestone" + seam.Number + "|TestLearner" + seam.Number + ")"
	args := []string{"test", "-race", "-tags", "learner" + seam.Number, "-v", "-run", pattern, "./..."}
	command, output, err := runSandboxedProjectCommand(ctx, dir, "go", args...)
	if err != nil {
		return command, output, err
	}
	if err := validateProjectTestOutput(seam.Number, output); err != nil {
		return command, output + "\n" + err.Error(), err
	}
	return command, output, nil
}

func validateProjectTestOutput(number, output string) error {
	for _, required := range []string{"--- PASS: TestMilestone" + number, "--- PASS: TestLearner" + number} {
		if !strings.Contains(output, required) {
			return fmt.Errorf("项目测试没有跑完：缺少 %s: %w", required, errors.New("project tests did not complete"))
		}
	}
	return nil
}

func validateProjectSeamSource(name, source string, seam projectSeam) error {
	parsed, err := parser.ParseFile(token.NewFileSet(), name, source, 0)
	if err != nil {
		return fmt.Errorf("这段代码无法解析: %w", err)
	}
	if parsed.Name.Name != "ledgeragent" {
		return errors.New("请把第一行的包名写成 package ledgeragent")
	}
	forbiddenImports := map[string]bool{
		"log": true, "net": true, "net/http": true, "os": true,
		"os/exec": true, "plugin": true, "runtime": true, "syscall": true,
		"testing": true, "unsafe": true,
	}
	for _, item := range parsed.Imports {
		path, unquoteErr := strconv.Unquote(item.Path.Value)
		if unquoteErr != nil || forbiddenImports[path] {
			return fmt.Errorf("企业项目代码禁止导入 %s", item.Path.Value)
		}
	}
	declared := ""
	for _, declaration := range parsed.Decls {
		switch value := declaration.(type) {
		case *ast.GenDecl:
			if value.Tok != token.IMPORT {
				return errors.New("这里请只写题目要求的函数，不要复制类型、变量或参考答案")
			}
		case *ast.FuncDecl:
			if value.Recv != nil || declared != "" || value.Name.Name != seam.Function {
				return fmt.Errorf("这道练习只能声明函数 %s", seam.Function)
			}
			inputs, err := fieldTypeNames(value.Type.Params)
			if err != nil || !equalStrings(inputs, seam.Inputs) {
				return fmt.Errorf("函数 %s 的参数必须是 %s", seam.Function, strings.Join(seam.Inputs, ", "))
			}
			outputs, err := fieldTypeNames(value.Type.Results)
			if err != nil || !equalStrings(outputs, seam.Outputs) {
				return fmt.Errorf("函数 %s 的返回值必须是 %s", seam.Function, strings.Join(seam.Outputs, ", "))
			}
			declared = value.Name.Name
		default:
			return errors.New("这段代码包含题目未要求的顶层声明，请只保留目标函数")
		}
	}
	if declared == "" {
		return fmt.Errorf("缺少练习要求的函数 %s", seam.Function)
	}
	if err := validateLearningSource(name, source); err != nil {
		return err
	}
	return nil
}

func fieldTypeNames(fields *ast.FieldList) ([]string, error) {
	if fields == nil {
		return nil, nil
	}
	var names []string
	for _, field := range fields.List {
		var formatted bytes.Buffer
		if err := format.Node(&formatted, token.NewFileSet(), field.Type); err != nil {
			return nil, err
		}
		count := len(field.Names)
		if count == 0 {
			count = 1
		}
		for index := 0; index < count; index++ {
			names = append(names, formatted.String())
		}
	}
	return names, nil
}

func equalStrings(left, right []string) bool {
	if len(left) != len(right) {
		return false
	}
	for index := range left {
		if left[index] != right[index] {
			return false
		}
	}
	return true
}

func copyRegularTree(sourceRoot, destinationRoot string) error {
	return filepath.WalkDir(sourceRoot, func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		info, err := entry.Info()
		if err != nil {
			return err
		}
		if info.Mode()&os.ModeSymlink != 0 || (!info.Mode().IsRegular() && !info.IsDir()) {
			return fmt.Errorf("ledger-agent 包含不允许的文件类型: %s", entry.Name())
		}
		relative, err := filepath.Rel(sourceRoot, path)
		if err != nil || relative == ".." || strings.HasPrefix(relative, ".."+string(filepath.Separator)) {
			return errors.New("ledger-agent 文件路径越界")
		}
		destination := filepath.Join(destinationRoot, relative)
		if info.IsDir() {
			return os.MkdirAll(destination, 0o700)
		}
		input, err := os.Open(path)
		if err != nil {
			return err
		}
		defer input.Close()
		output, err := os.OpenFile(destination, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
		if err != nil {
			return err
		}
		_, copyErr := io.Copy(output, input)
		closeErr := output.Close()
		if copyErr != nil {
			return copyErr
		}
		if closeErr != nil {
			return closeErr
		}
		return nil
	})
}

func (s *server) find(id string) (unit, bool) {
	for _, chapter := range s.book.Chapters {
		if chapter.ID == id {
			return chapter, true
		}
		for _, supplement := range chapter.Supplements {
			if supplement.ID == id {
				return supplement, true
			}
		}
	}
	return unit{}, false
}

func runFiles(ctx context.Context, files map[string]string, name string, args ...string) (string, string, error) {
	sandboxRoot := "/private/var/tmp/manga-go-sandboxes"
	if err := os.MkdirAll(sandboxRoot, 0o700); err != nil {
		return "", err.Error(), err
	}
	dir, err := os.MkdirTemp(sandboxRoot, "run-*")
	if err != nil {
		return "", err.Error(), err
	}
	defer os.RemoveAll(dir)
	for name, content := range files {
		if strings.HasSuffix(name, ".go") {
			if err := validateLearningSource(name, content); err != nil {
				return "source policy", err.Error(), err
			}
		}
		if err := os.WriteFile(filepath.Join(dir, name), []byte(content), 0o600); err != nil {
			return "", err.Error(), err
		}
	}
	profile := fmt.Sprintf(`(version 1)
(allow default)
(deny network*)
(deny file-read* (subpath "/Users"))
(deny file-read* (subpath "/etc"))
(deny file-read* (subpath "/private/etc"))
(deny file-read* (subpath "/private/tmp"))
(deny file-read* (subpath "/Volumes"))
(deny file-read* (subpath "/Applications"))
(deny file-write*)
(allow file-write* (literal "/dev/null"))
(allow file-write* (subpath %q))`, dir)
	command := strings.Join(append([]string{name}, args...), " ")
	// On macOS RLIMIT_NPROC counts every process owned by the login user, so a
	// small `ulimit -u` can prevent the Go compiler itself from starting. The
	// server's semaphore and wall-clock timeout bound exercise process usage.
	shell := "ulimit -t 8; ulimit -n 64; ulimit -f 131072; exec " + shellJoin(name, args...)
	env := []string{"PATH=" + os.Getenv("PATH"), "LANG=C.UTF-8", "LC_ALL=C.UTF-8", "CGO_ENABLED=0", "GO111MODULE=off", "GOWORK=off", "GOPROXY=off", "GOTELEMETRY=off", "GOMAXPROCS=2", "HOME=" + dir, "TMPDIR=" + dir, "GOCACHE=" + filepath.Join(dir, "go-cache"), "GOMODCACHE=" + filepath.Join(dir, "go-mod-cache")}
	return runCommandFiles(ctx, dir, env, command, "sandbox-exec", "-p", profile, "/bin/sh", "-c", shell)
}

func runSandboxedProjectCommand(ctx context.Context, dir, name string, args ...string) (string, string, error) {
	tempDir := filepath.Join(dir, ".tmp")
	if err := os.MkdirAll(tempDir, 0o700); err != nil {
		return "", err.Error(), err
	}
	profile := fmt.Sprintf(`(version 1)
(allow default)
(deny network*)
(allow network-inbound (local ip "localhost:*"))
(allow network-outbound (remote ip "localhost:*"))
(deny file-read* (subpath "/Users"))
(deny file-read* (subpath "/etc"))
(deny file-read* (subpath "/private/etc"))
(deny file-read* (subpath "/private/tmp"))
(deny file-read* (subpath "/Volumes"))
(deny file-read* (subpath "/Applications"))
(deny file-write*)
(allow file-write* (literal "/dev/null"))
(allow file-write* (subpath %q))`, dir)
	command := strings.Join(append([]string{name}, args...), " ")
	shell := "ulimit -t 55; ulimit -n 128; ulimit -f 131072; exec " + shellJoin(name, args...)
	env := []string{
		"PATH=" + os.Getenv("PATH"),
		"LANG=C.UTF-8",
		"LC_ALL=C.UTF-8",
		"CGO_ENABLED=1",
		"GO111MODULE=on",
		"GOWORK=off",
		"GOPROXY=off",
		"GOSUMDB=off",
		"GOTELEMETRY=off",
		"GOMAXPROCS=2",
		"HOME=" + dir,
		"TMPDIR=" + tempDir,
		"GOCACHE=" + filepath.Join(dir, "go-cache"),
		"GOMODCACHE=" + filepath.Join(dir, "go-mod-cache"),
	}
	return runCommandFiles(ctx, dir, env, command, "sandbox-exec", "-p", profile, "/bin/sh", "-c", shell)
}

func shellJoin(name string, args ...string) string {
	parts := append([]string{name}, args...)
	for index, part := range parts {
		parts[index] = "'" + strings.ReplaceAll(part, "'", `'"'"'`) + "'"
	}
	return strings.Join(parts, " ")
}

func runExternalCommand(ctx context.Context, dir, name string, args ...string) (string, string, error) {
	command := strings.Join(append([]string{name}, args...), " ")
	env := []string{
		"PATH=" + os.Getenv("PATH"),
		"LANG=C.UTF-8",
		"LC_ALL=C.UTF-8",
		"CGO_ENABLED=1",
		"GOWORK=off",
		"GOTELEMETRY=off",
		"GOMAXPROCS=2",
		"HOME=" + os.Getenv("HOME"),
		"TMPDIR=" + os.TempDir(),
	}
	return runCommandFiles(ctx, dir, env, command, name, args...)
}

func runCommandFiles(ctx context.Context, dir string, env []string, command, name string, args ...string) (string, string, error) {
	cmd := exec.CommandContext(ctx, name, args...)
	cmd.Dir = dir
	cmd.Env = env
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error {
		if cmd.Process == nil {
			return os.ErrProcessDone
		}
		err := syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
		if errors.Is(err, syscall.ESRCH) {
			return os.ErrProcessDone
		}
		return err
	}
	cmd.WaitDelay = 2 * time.Second
	output := cappedBuffer{limit: maxOutput + 1}
	cmd.Stdout, cmd.Stderr = &output, &output
	err := cmd.Run()
	if ctx.Err() != nil {
		return command, output.String(), ctx.Err()
	}
	return command, output.String(), err
}

func validateLearningSource(name, source string) error {
	parsed, err := parser.ParseFile(token.NewFileSet(), name, source, 0)
	if err != nil {
		return err
	}
	forbidden := map[string]bool{"os/exec": true, "syscall": true, "unsafe": true, "plugin": true}
	osAliases := map[string]bool{}
	for _, item := range parsed.Imports {
		path, err := strconv.Unquote(item.Path.Value)
		if err != nil || forbidden[path] {
			return fmt.Errorf("教学运行器禁止导入 %s", item.Path.Value)
		}
		if path == "os" {
			alias := "os"
			if item.Name != nil {
				alias = item.Name.Name
			}
			osAliases[alias] = true
		}
	}
	blocked := false
	ast.Inspect(parsed, func(node ast.Node) bool {
		switch value := node.(type) {
		case *ast.SelectorExpr:
			name, ok := value.X.(*ast.Ident)
			blocked = blocked || (ok && osAliases[name.Name] && value.Sel.Name == "StartProcess")
		case *ast.Ident:
			blocked = blocked || (osAliases["."] && value.Name == "StartProcess")
		}
		return !blocked
	})
	if blocked {
		return errors.New("教学运行器禁止创建子进程")
	}
	return nil
}

func sameOrigin(r *http.Request) bool {
	if !loopbackHost(r.Host) {
		return false
	}
	origin := r.Header.Get("Origin")
	if origin == "" {
		return true
	}
	parsed, err := url.Parse(origin)
	return err == nil && parsed.Scheme == "http" && strings.EqualFold(parsed.Host, r.Host)
}

func loopbackHost(host string) bool {
	hostname := host
	if parsed, _, err := net.SplitHostPort(host); err == nil {
		hostname = parsed
	}
	hostname = strings.Trim(hostname, "[]")
	return strings.EqualFold(hostname, "localhost") || net.ParseIP(hostname).IsLoopback()
}

func noCache(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		next.ServeHTTP(w, r)
	})
}

func writeError(w http.ResponseWriter, status int, message string) {
	w.WriteHeader(status)
	_, _ = io.WriteString(w, fmt.Sprintf(`{"ok":false,"output":%q}`, message))
}
