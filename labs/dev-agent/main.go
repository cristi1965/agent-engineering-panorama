package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	if err := cli(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
func cli(args []string) error {
	if len(args) == 0 {
		return fmt.Errorf("usage: go run . demo|run|resume|inspect [flags]")
	}
	cmd := args[0]
	fs := flag.NewFlagSet(cmd, flag.ContinueOnError)
	path := fs.String("session", ".sessions/demo.json", "snapshot")
	root := fs.String("materials", "materials", "materials directory")
	budget := fs.Int("budget", 16, "total model turn budget")
	timeout := fs.Duration("timeout", 30*time.Second, "deadline")
	project := fs.String("project", "release-console", "project")
	env := fs.String("env", "staging", "environment")
	user := fs.String("user", "reader", "identity")
	if err := fs.Parse(args[1:]); err != nil {
		return err
	}
	if fs.NArg() != 0 {
		return fmt.Errorf("unexpected arguments")
	}
	scope := Scope{*project, *env, *user}
	if !scope.Allowed() {
		return fmt.Errorf("scope denied before model or file access")
	}
	if cmd != "demo" && cmd != "run" && cmd != "resume" && cmd != "inspect" {
		return fmt.Errorf("unknown command")
	}
	if cmd == "demo" {
		f, err := os.CreateTemp("", "dev-agent-demo-*.json")
		if err != nil {
			return err
		}
		*path = f.Name()
		f.Close()
		os.Remove(*path)
		fmt.Println("MOCK 离线脚本演示；不是实际模型诊断。会话:", *path)
	}
	st, err := OpenStore(*path)
	if err != nil {
		return err
	}
	defer st.Close()
	var s *Session
	if cmd == "resume" || cmd == "inspect" {
		s, err = st.Load()
		if err != nil {
			return err
		}
		if !s.Scope.Allowed() {
			return fmt.Errorf("stored scope denied")
		}
	} else {
		if _, err = os.Stat(*path); !os.IsNotExist(err) {
			return fmt.Errorf("session exists; use resume or new -session")
		}
		mode, modeErr := providerMode(cmd)
		if modeErr != nil {
			return modeErr
		}
		s = newSession(scope)
		s.ProviderMode = mode
		if err = st.Save(s); err != nil {
			return err
		}
	}
	if cmd == "inspect" {
		fmt.Println(encoded(s))
		return nil
	}
	if s.ProviderMode != "mock" && s.ProviderMode != "real" {
		return fmt.Errorf("session has missing or invalid providerMode; inspect it and start a new session")
	}
	// A finished session only returns its saved answer; no provider is constructed.
	if s.Done {
		if len(s.Messages) == 0 {
			return fmt.Errorf("completed session has no saved answer")
		}
		fmt.Println("已保存结果，模式:", s.ProviderMode)
		fmt.Println(s.Messages[len(s.Messages)-1].Content)
		return nil
	}
	mode, err := providerMode(cmd)
	if err != nil {
		return err
	}
	if mode != s.ProviderMode {
		return fmt.Errorf("provider mode mismatch: saved %s, requested %s; set DEV_AGENT_PROVIDER=%s to resume", s.ProviderMode, mode, s.ProviderMode)
	}
	var provider Provider = Mock{}
	if mode == "real" {
		key := os.Getenv("OPENAI_API_KEY")
		base := os.Getenv("OPENAI_BASE_URL")
		model := os.Getenv("OPENAI_MODEL")
		if key == "" || base == "" || model == "" {
			return fmt.Errorf("real mode requires OPENAI_API_KEY, OPENAI_BASE_URL including /v1, OPENAI_MODEL")
		}
		provider = &HTTPProvider{BaseURL: base, Key: key, Model: model}
		fmt.Println("REAL HTTP 模型模式")
	} else if cmd != "demo" {
		if v := os.Getenv("DEV_AGENT_PROVIDER"); v != "" && v != "mock" {
			return fmt.Errorf("unknown provider")
		}
		fmt.Println("MOCK 离线脚本模式")
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	ctx, cancel := context.WithTimeout(ctx, *timeout)
	defer cancel()
	a := Agent{provider, &Materials{Root: *root}, st, *budget}
	if err = a.Run(ctx, s); err != nil {
		return err
	}
	fmt.Println(s.Messages[len(s.Messages)-1].Content)
	return nil
}

// Missing configuration means mock only for new/default runs, never a mode migration.
func providerMode(cmd string) (string, error) {
	if cmd == "demo" {
		return "mock", nil
	}
	v := os.Getenv("DEV_AGENT_PROVIDER")
	if v == "" {
		v = "mock"
	}
	if v != "mock" && v != "real" {
		return "", fmt.Errorf("unknown provider")
	}
	return v, nil
}
