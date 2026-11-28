//go:build !learner09

package ledgeragent

func evaluateContext(records []MemoryRecord, revoked string, bundle ContextBundle, currentScope string, currentEpoch int64) ContextDecision {
	invalid := make(map[string]bool)
	if revoked != "" {
		invalid[revoked] = true
	}
	for changed := true; changed; {
		changed = false
		for _, record := range records {
			if invalid[record.Key] {
				continue
			}
			for _, source := range record.Sources {
				if invalid[source] {
					invalid[record.Key] = true
					changed = true
					break
				}
			}
		}
	}

	decision := ContextDecision{Deliver: bundle.Scope == currentScope && bundle.Epoch == currentEpoch}
	byKey := make(map[string]MemoryRecord, len(records))
	for _, record := range records {
		byKey[record.Key] = record
		if invalid[record.Key] {
			decision.InvalidKeys = append(decision.InvalidKeys, record.Key)
		}
	}
	for _, key := range bundle.Keys {
		record, found := byKey[key]
		if !found || !record.Active || invalid[key] || bundle.Digests[key] == "" || bundle.Digests[key] != record.ContentDigest {
			decision.Deliver = false
		}
	}
	return decision
}
