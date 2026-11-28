package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

func itoa(n int) string { return strconv.Itoa(n) }

var files = []string{"prd.md", "deployment.md", "frontend.js", "backend.go.txt", "request.log"}

type Materials struct {
	Root  string
	Reads int
}

func (m *Materials) read(name string) ([]Evidence, error) {
	ok := false
	for _, f := range files {
		if f == name {
			ok = true
		}
	}
	if !ok {
		return nil, fmt.Errorf("file not allowed")
	}
	// Reject symlinks in every ancestor, including the configured root.
	abs, err := filepath.Abs(m.Root)
	if err != nil {
		return nil, err
	}
	p := string(filepath.Separator)
	for _, part := range strings.Split(strings.TrimPrefix(abs, p), p) {
		p = filepath.Join(p, part)
		st, e := os.Lstat(p)
		if e != nil {
			return nil, e
		}
		if st.Mode()&os.ModeSymlink != 0 {
			return nil, fmt.Errorf("symlink denied")
		}
	}
	p = filepath.Join(abs, name)
	st, err := os.Lstat(p)
	if err != nil {
		return nil, err
	}
	if !st.Mode().IsRegular() || st.Size() > 65536 {
		return nil, fmt.Errorf("unsafe or oversized file")
	}
	f, err := os.Open(p)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	actual, err := f.Stat()
	if err != nil || !os.SameFile(st, actual) {
		return nil, fmt.Errorf("file changed")
	}
	b, err := io.ReadAll(io.LimitReader(f, 65537))
	if err != nil {
		return nil, err
	}
	if len(b) > 65536 {
		return nil, fmt.Errorf("oversized file")
	}
	m.Reads++
	h := sha256.Sum256(b)
	v := hex.EncodeToString(h[:])
	var out []Evidence
	for i, line := range strings.Split(strings.TrimSuffix(string(b), "\n"), "\n") {
		out = append(out, Evidence{name, i + 1, v, line})
	}
	return out, nil
}
func strict(s string, v any) error {
	d := json.NewDecoder(bytes.NewBufferString(s))
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		return err
	}
	var extra any
	if d.Decode(&extra) != io.EOF {
		return fmt.Errorf("trailing JSON")
	}
	return nil
}
func (m *Materials) Execute(c Call) Result {
	switch c.Function.Name {
	case "read":
		var a struct {
			File *string `json:"file"`
		}
		if err := strict(c.Function.Arguments, &a); err != nil || a.File == nil {
			return Result{Error: "read requires only file"}
		}
		e, err := m.read(*a.File)
		if err != nil {
			return Result{Error: err.Error()}
		}
		return Result{Evidence: e}
	case "search":
		var a struct {
			Query *string `json:"query"`
		}
		if err := strict(c.Function.Arguments, &a); err != nil || a.Query == nil || len(*a.Query) == 0 || len(*a.Query) > 100 {
			return Result{Error: "search requires query (1..100 bytes)"}
		}
		var out []Evidence
		for _, f := range files {
			es, err := m.read(f)
			if err != nil {
				return Result{Error: err.Error()}
			}
			for _, e := range es {
				if strings.Contains(strings.ToLower(e.Text), strings.ToLower(*a.Query)) {
					out = append(out, e)
				}
			}
		}
		return Result{Evidence: out}
	default:
		return Result{Error: "unknown tool"}
	}
}
