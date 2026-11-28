package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"
)

type Decision struct {
	Kind string          `json:"kind"`
	Tool string          `json:"tool,omitempty"`
	Args json.RawMessage `json:"args,omitempty"`
	Text string          `json:"text,omitempty"`
}

type Model interface {
	Decide(context.Context, []Message) ([]byte, error)
}
type Tool interface {
	Name() string
	Call(context.Context, json.RawMessage) (string, error)
}
type Message struct{ Role, Content string }

type Agent struct {
	Model    Model
	Tools    map[string]Tool
	MaxSteps int
}

func (a Agent) Run(ctx context.Context, input string) (string, error) {
	if a.Model == nil || a.MaxSteps <= 0 {
		return "", errors.New("model and positive MaxSteps are required")
	}
	messages := []Message{{Role: "user", Content: input}}
	for step := 1; step <= a.MaxSteps; step++ {
		if err := ctx.Err(); err != nil {
			return "", err
		}
		raw, err := a.Model.Decide(ctx, messages)
		if err != nil {
			return "", fmt.Errorf("model step %d: %w", step, err)
		}
		decision, err := decodeDecision(raw)
		if err != nil {
			return "", fmt.Errorf("model step %d: %w", step, err)
		}
		if decision.Kind == "answer" {
			return decision.Text, nil
		}
		if decision.Kind != "tool" {
			return "", fmt.Errorf("model step %d: unknown kind %q", step, decision.Kind)
		}
		tool, ok := a.Tools[decision.Tool]
		if !ok {
			return "", fmt.Errorf("tool %q is not allowed", decision.Tool)
		}
		result, err := tool.Call(ctx, decision.Args)
		if err != nil {
			return "", fmt.Errorf("tool %s: %w", decision.Tool, err)
		}
		messages = append(messages, Message{Role: "assistant", Content: string(raw)}, Message{Role: "tool", Content: result})
	}
	return "", fmt.Errorf("agent stopped after %d steps", a.MaxSteps)
}

func decodeDecision(raw []byte) (Decision, error) {
	var d Decision
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&d); err != nil {
		return d, err
	}
	var extra any
	if err := dec.Decode(&extra); err != io.EOF {
		if err == nil {
			return d, errors.New("multiple JSON values are not allowed")
		}
		return d, err
	}
	if d.Kind != "answer" && d.Kind != "tool" {
		return d, fmt.Errorf("unknown decision kind %q", d.Kind)
	}
	if d.Kind == "answer" && d.Text == "" {
		return d, errors.New("answer text is required")
	}
	if d.Kind == "tool" && (d.Tool == "" || len(d.Args) == 0) {
		return d, errors.New("tool and args are required")
	}
	return d, nil
}

type DemoModel struct{}

func (m *DemoModel) Decide(_ context.Context, messages []Message) ([]byte, error) {
	if len(messages) == 1 {
		return []byte(`{"kind":"tool","tool":"ledger.lookup","args":{"month":"2026-11"}}`), nil
	}
	if len(messages) >= 3 && messages[len(messages)-1].Role == "tool" && strings.Contains(messages[len(messages)-1].Content, `"total_cents":3600`) {
		return []byte(`{"kind":"answer","text":"11 月共 2 笔，合计 36 元。"}`), nil
	}
	return nil, errors.New("model did not receive the ledger result")
}

type LookupTool struct{}

func (LookupTool) Name() string { return "ledger.lookup" }
func (LookupTool) Call(_ context.Context, raw json.RawMessage) (string, error) {
	var args struct {
		Month string `json:"month"`
	}
	if err := json.Unmarshal(raw, &args); err != nil || args.Month == "" {
		return "", errors.New("month is required")
	}
	return `{"count":2,"total_cents":3600,"month":"2026-11"}`, nil
}

func main() {
	model := &DemoModel{}
	agent := Agent{Model: model, MaxSteps: 3, Tools: map[string]Tool{"ledger.lookup": LookupTool{}}}
	answer, err := agent.Run(context.Background(), "查蜜雪冰城示例门店 2026 年 11 月订单")
	if err != nil {
		panic(err)
	}
	fmt.Println(answer)
}
