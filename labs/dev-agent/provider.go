package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
)

var toolSpecs = []any{
	map[string]any{"type": "function", "function": map[string]any{"name": "read", "description": "Read an allowlisted project file with line numbers and SHA256 version", "strict": true, "parameters": map[string]any{"type": "object", "properties": map[string]any{"file": map[string]any{"type": "string", "enum": files}}, "required": []string{"file"}, "additionalProperties": false}}},
	map[string]any{"type": "function", "function": map[string]any{"name": "search", "description": "Search project files for a literal string", "strict": true, "parameters": map[string]any{"type": "object", "properties": map[string]any{"query": map[string]any{"type": "string"}}, "required": []string{"query"}, "additionalProperties": false}}},
}

type HTTPProvider struct {
	BaseURL, Key, Model string
	Client              *http.Client
}

func (p *HTTPProvider) Complete(ctx context.Context, ms []Message) (Message, error) {
	body, _ := json.Marshal(map[string]any{"model": p.Model, "messages": ms, "tools": toolSpecs, "tool_choice": "auto", "stream": false})
	req, err := http.NewRequestWithContext(ctx, "POST", strings.TrimRight(p.BaseURL, "/")+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return Message{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+p.Key)
	client := p.Client
	if client == nil {
		client = http.DefaultClient
	}
	res, err := client.Do(req)
	if err != nil {
		return Message{}, err
	}
	defer res.Body.Close()
	b, err := io.ReadAll(io.LimitReader(res.Body, 1048577))
	if err != nil {
		return Message{}, err
	}
	if len(b) > 1048576 {
		return Message{}, fmt.Errorf("model response exceeds 1 MiB")
	}
	if res.StatusCode != 200 {
		return Message{}, fmt.Errorf("model HTTP %d", res.StatusCode)
	}
	var data struct {
		Choices []struct {
			Message Message `json:"message"`
			Finish  string  `json:"finish_reason"`
		} `json:"choices"`
	}
	if err = json.Unmarshal(b, &data); err != nil {
		return Message{}, err
	}
	if len(data.Choices) != 1 {
		return Message{}, fmt.Errorf("expected one choice")
	}
	c := data.Choices[0]
	if c.Finish != "stop" && c.Finish != "tool_calls" {
		return Message{}, fmt.Errorf("incomplete model response: %s", c.Finish)
	}
	if c.Message.Role != "assistant" {
		return Message{}, fmt.Errorf("invalid model role")
	}
	return c.Message, nil
}

// Mock is a scripted protocol demonstration, never a model capability claim.
type Mock struct{}

func (Mock) Complete(ctx context.Context, ms []Message) (Message, error) {
	if err := ctx.Err(); err != nil {
		return Message{}, err
	}
	seen := map[string]bool{}
	var refs []string
	for _, m := range ms {
		if m.Role == "tool" {
			var r Result
			_ = json.Unmarshal([]byte(m.Content), &r)
			for _, e := range r.Evidence {
				seen[e.File] = true
				refs = append(refs, e.Ref())
			}
		}
	}
	for i, f := range files {
		if !seen[f] {
			var c Call
			c.ID = "mock-" + itoa(i)
			c.Type = "function"
			c.Function.Name = "read"
			c.Function.Arguments = encoded(map[string]string{"file": f})
			return Message{Role: "assistant", Calls: []Call{c}}, nil
		}
	}
	return Message{Role: "assistant", Content: encoded(Answer{Verdict: "confirmed", Summary: "离线脚本示例：PRD-7 r3 要求 state=ready，前端却提交 display_state；后端只认 state，因此 t-42 返回 400 FIELD_MISSING。前端请求前已提示成功，失败只 console.warn，未撤销提示。部署映射 web-a1 -> portal commit a111111、api-b2 -> service commit b222222。此为固定脚本答案，不代表真实模型诊断。", Refs: refs})}, nil
}
