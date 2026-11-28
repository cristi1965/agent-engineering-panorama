package main

import (
	"context"
	"encoding/json"
)

type Call struct {
	ID       string `json:"id"`
	Type     string `json:"type"`
	Function struct {
		Name      string `json:"name"`
		Arguments string `json:"arguments"`
	} `json:"function"`
}
type Message struct {
	Role    string `json:"role"`
	Content string `json:"content,omitempty"`
	Calls   []Call `json:"tool_calls,omitempty"`
	CallID  string `json:"tool_call_id,omitempty"`
}
type Scope struct {
	Project string `json:"project"`
	Env     string `json:"env"`
	User    string `json:"user"`
}

func (s Scope) Allowed() bool {
	return s.Project == "release-console" && s.Env == "staging" && s.User == "reader"
}

type Evidence struct {
	File    string `json:"file"`
	Line    int    `json:"line"`
	Version string `json:"version"`
	Text    string `json:"text"`
}

func (e Evidence) Ref() string { return e.File + ":" + itoa(e.Line) + "@" + e.Version }

type Result struct {
	Evidence []Evidence `json:"evidence,omitempty"`
	Error    string     `json:"error,omitempty"`
}
type Session struct {
	ProviderMode string              `json:"providerMode"`
	ID           string              `json:"id"`
	Scope        Scope               `json:"scope"`
	Messages     []Message           `json:"messages"`
	Evidence     map[string]Evidence `json:"evidence"`
	Used         int                 `json:"used"`
	Done         bool                `json:"done"`
}
type Provider interface {
	Complete(context.Context, []Message) (Message, error)
}

func encoded(v any) string { b, _ := json.Marshal(v); return string(b) }
