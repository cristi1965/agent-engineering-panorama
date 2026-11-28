const fs = require('fs');
const path = require('path');

const lab = path.resolve(__dirname, '../interactive/labs/ledger-agent');
const seams = [
  'supplement-go-ai-01',
  'supplement-go-ai-02',
  'supplement-go-ai-03',
  'supplement-go-ai-04',
  'supplement-go-ai-05',
  'supplement-go-ai-06',
  'supplement-go-ai-07',
  'supplement-go-ai-08',
  'supplement-workbench-revocable-context',
];
const answers = Object.fromEntries(seams.map((id, index) => {
  const number = String(index + 1).padStart(2, '0');
  const code = fs.readFileSync(path.join(lab, `seam_${number}_reference.go`), 'utf8');
  return [id, code.replace(`//go:build !learner${number}`, `//go:build learner${number}`)];
}));

Object.assign(answers, {
  'chapter-17': `package main
import "errors"
var ErrBadOutput = errors.New("bad tool output")
type ToolResult struct { Status, Digest string }
func validateToolResult(r ToolResult) error {
    if r.Status != "ok" || r.Digest == "" { return ErrBadOutput }
    return nil
}
`,
  'chapter-18': `package main
func needsApproval(effect string) bool {
    return effect != "read"
}
`,
  'chapter-19': `package main
type Step struct { State, CallID string }
func reconcile(s Step) (string, bool) {
    if s.State == "unknown" && s.CallID != "" { return s.CallID, true }
    return "", false
}
`,
  'chapter-20': `package main
func assemble(parts []string, budget int) []string {
    out := []string{}
    for _, part := range parts {
        if len(part) > budget { break }
        out = append(out, part)
        budget -= len(part)
    }
    return out
}
`,
  'chapter-21': `package main
func allowed(name string, write, approved bool, allow map[string]bool) bool {
    if !allow[name] { return false }
    return !write || approved
}
`,
  'chapter-22': `package main
func mayRetry(attempt, max, elapsed, budget int, retryable bool) bool {
    return retryable && attempt < max && elapsed < budget
}
`,
  'chapter-23': `package main
func promotable(i, t, r, a bool) bool {
    return i && t && r && a
}
`,
  'chapter-24': `package main
type Receipt struct { Tenant, CallID, Outcome, Digest string }
func acceptReceipt(r Receipt, tenant, callID string) bool {
    return r.Tenant == tenant && r.CallID == callID && r.Outcome == "succeeded" && r.Digest != ""
}
`,
});

module.exports = answers;
