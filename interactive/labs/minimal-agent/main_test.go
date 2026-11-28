package main

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestAgentCompletesToolThenAnswer(t *testing.T) {
	got, err := (Agent{Model: &DemoModel{}, MaxSteps: 3, Tools: map[string]Tool{"ledger.lookup": LookupTool{}}}).Run(context.Background(), "查账")
	if err != nil || got != "11 月共 2 笔，合计 36 元。" {
		t.Fatalf("got=%q err=%v", got, err)
	}
}

type badModel struct{}

func (badModel) Decide(context.Context, []Message) ([]byte, error) {
	return []byte(`{"kind":"tool","tool":"shell","args":{}}`), nil
}
func TestAgentRejectsUnknownTool(t *testing.T) {
	_, err := (Agent{Model: badModel{}, MaxSteps: 2, Tools: map[string]Tool{}}).Run(context.Background(), "做危险事")
	if err == nil {
		t.Fatal("want unknown tool error")
	}
}

type loopModel struct{}

func (loopModel) Decide(context.Context, []Message) ([]byte, error) {
	return []byte(`{"kind":"tool","tool":"ledger.lookup","args":{"month":"2026-11"}}`), nil
}
func TestAgentStopsAtStepLimit(t *testing.T) {
	_, err := (Agent{Model: loopModel{}, MaxSteps: 2, Tools: map[string]Tool{"ledger.lookup": LookupTool{}}}).Run(context.Background(), "循环")
	if err == nil {
		t.Fatal("want step limit")
	}
}

type badJSONModel struct{}

func (badJSONModel) Decide(context.Context, []Message) ([]byte, error) {
	return []byte(`{"kind":"answer","text":"ok"} trailing`), nil
}
func TestAgentRejectsTrailingJSON(t *testing.T) {
	_, err := (Agent{Model: badJSONModel{}, MaxSteps: 1}).Run(context.Background(), "坏 JSON")
	if err == nil {
		t.Fatal("want strict JSON error")
	}
}

type waitingModel struct{}

func (waitingModel) Decide(ctx context.Context, _ []Message) ([]byte, error) {
	<-ctx.Done()
	return nil, ctx.Err()
}
func TestAgentHonorsCancellation(t *testing.T) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Millisecond)
	defer cancel()
	_, err := (Agent{Model: waitingModel{}, MaxSteps: 1}).Run(ctx, "取消")
	if !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("want deadline, got %v", err)
	}
}
