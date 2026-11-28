package ledgeragent

// MemoryRecord is a course fixture for one already-scoped memory store.
// The source project uses SQLite; this fixture keeps only the contract under test.
type MemoryRecord struct {
	Key           string
	Sources       []string
	Active        bool
	ContentDigest string
}

type ContextBundle struct {
	Scope   string
	Epoch   int64
	Keys    []string
	Digests map[string]string
}

type ContextDecision struct {
	InvalidKeys []string
	Deliver     bool
}
