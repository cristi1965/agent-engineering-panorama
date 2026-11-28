package ledgeragent

import (
	"reflect"
	"testing"
)

func TestMilestone09RevocationAndDelivery(t *testing.T) {
	records := []MemoryRecord{
		{Key: "source", Active: true, ContentDigest: "sha256:source-v1"},
		{Key: "summary", Sources: []string{"source"}, Active: true, ContentDigest: "sha256:summary-v1"},
		{Key: "recommendation", Sources: []string{"summary"}, Active: true, ContentDigest: "sha256:recommendation-v1"},
		{Key: "independent", Active: true, ContentDigest: "sha256:independent-v1"},
		{Key: "inactive", Active: false, ContentDigest: "sha256:inactive-v1"},
	}

	current := evaluateContext(records, "", ContextBundle{Scope: "tenant-a/user-a/project-a", Epoch: 7, Keys: []string{"recommendation"}, Digests: map[string]string{"recommendation": "sha256:recommendation-v1"}}, "tenant-a/user-a/project-a", 7)
	if !current.Deliver || len(current.InvalidKeys) != 0 {
		t.Fatalf("current bundle rejected: %#v", current)
	}

	stale := evaluateContext(records, "source", ContextBundle{Scope: "tenant-a/user-a/project-a", Epoch: 7, Keys: []string{"recommendation"}, Digests: map[string]string{"recommendation": "sha256:recommendation-v1"}}, "tenant-a/user-a/project-a", 8)
	wantInvalid := []string{"source", "summary", "recommendation"}
	if stale.Deliver || !reflect.DeepEqual(stale.InvalidKeys, wantInvalid) {
		t.Fatalf("revocation closure = %#v, want invalid=%v and no delivery", stale, wantInvalid)
	}

	revokedAtCurrentEpoch := evaluateContext(records, "source", ContextBundle{Scope: "tenant-a/user-a/project-a", Epoch: 8, Keys: []string{"recommendation"}, Digests: map[string]string{"recommendation": "sha256:recommendation-v1"}}, "tenant-a/user-a/project-a", 8)
	if revokedAtCurrentEpoch.Deliver {
		t.Fatal("revoked derived record was delivered at the current epoch")
	}

	wrongScope := evaluateContext(records, "", ContextBundle{Scope: "tenant-a/user-a/project-a", Epoch: 8, Keys: []string{"independent"}, Digests: map[string]string{"independent": "sha256:independent-v1"}}, "tenant-b/user-b/project-b", 8)
	if wrongScope.Deliver {
		t.Fatal("cross-scope bundle was delivered")
	}

	for name, bundle := range map[string]ContextBundle{
		"inactive record": {Scope: "tenant-a/user-a/project-a", Epoch: 8, Keys: []string{"inactive"}, Digests: map[string]string{"inactive": "sha256:inactive-v1"}},
		"missing record":  {Scope: "tenant-a/user-a/project-a", Epoch: 8, Keys: []string{"missing"}, Digests: map[string]string{"missing": "sha256:missing-v1"}},
		"changed content": {Scope: "tenant-a/user-a/project-a", Epoch: 8, Keys: []string{"independent"}, Digests: map[string]string{"independent": "sha256:independent-v0"}},
	} {
		if evaluateContext(records, "", bundle, "tenant-a/user-a/project-a", 8).Deliver {
			t.Fatalf("%s bundle was delivered", name)
		}
	}

	otherScope := evaluateContext(records, "", ContextBundle{Scope: "tenant-b/user-b/project-b", Epoch: 3, Keys: []string{"independent"}, Digests: map[string]string{"independent": "sha256:independent-v1"}}, "tenant-b/user-b/project-b", 3)
	if !otherScope.Deliver {
		t.Fatal("unrelated current scope was invalidated")
	}
}
