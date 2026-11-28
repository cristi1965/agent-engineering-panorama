module.exports = {
  'chapter-1': `package main

import "errors"

var ErrInvalidPrice = errors.New("invalid price")
var ErrInsufficientPayment = errors.New("insufficient payment")

func settle(price, paid int64) (int64, error) {
    if price <= 0 {
        return 0, ErrInvalidPrice
    }
    if paid < price {
        return 0, ErrInsufficientPayment
    }
    return paid - price, nil
}
`,
  'chapter-2': `package main

import "encoding/json"

type Bill struct {
    ID string \`json:"id"\`
    AmountCents int64 \`json:"amount_cents"\`
}

func encodeBill(b Bill) ([]byte, error) {
    return json.Marshal(b)
}
`,
  'chapter-3': `package main

func clone(src []string) []string {
    return append([]string(nil), src...)
}
`,
  'chapter-4': `package main

type Reader interface {
    Get(id string) (string, error)
}

func readName(store Reader, id string) (string, error) {
    return store.Get(id)
}
`,
  'chapter-5': `package main

import "strings"

func canImport(from, to string) bool {
    if strings.HasPrefix(from, "internal/") && strings.HasPrefix(to, "cmd/") {
        return false
    }
    return true
}
`,
  'chapter-6': `package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func loadBill(id string) error {
    return fmt.Errorf("bill %s: %w", id, ErrNotFound)
}
`,
  'chapter-7': `package main

import "sync"

func count(n int) int {
    var wg sync.WaitGroup
    var mu sync.Mutex
    total := 0
    for i := 0; i < n; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            mu.Lock()
            total++
            mu.Unlock()
        }()
    }
    wg.Wait()
    return total
}
`,
  'chapter-8': `package main

import "context"

func stream(ctx context.Context, values []int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for _, value := range values {
            select {
            case <-ctx.Done():
                return
            case out <- value:
            }
        }
    }()
    return out
}
`,
  'chapter-9': `package main

import "errors"

var ErrUnauthorized = errors.New("unauthorized")
var ErrInvalid = errors.New("invalid")

type CreateRequest struct {
    Tenant, ClientUser string
    Amount int
}

func validateCreate(r CreateRequest) error {
    if r.Tenant == "" || r.ClientUser != "" {
        return ErrUnauthorized
    }
    if r.Amount <= 0 {
        return ErrInvalid
    }
    return nil
}
`,
  'chapter-10': `package main

type BillStore interface {
    Save(string, int) error
}

type Service struct {
    store BillStore
}

func (s Service) Create(id string, amount int) error {
    return s.store.Save(id, amount)
}
`,
  'chapter-11': `package main

type Ledger struct {
    byKey map[string]string
    writes int
}

func (l *Ledger) Create(key, id string) string {
    if l.byKey == nil {
        l.byKey = make(map[string]string)
    }
    if existing, ok := l.byKey[key]; ok {
        return existing
    }
    l.byKey[key] = id
    l.writes++
    return id
}
`,
  'chapter-12': `package main

type Entry struct {
    Value string
    Version int
}

func putNewer(c map[string]Entry, k string, n Entry) bool {
    if old, ok := c[k]; ok && old.Version >= n.Version {
        return false
    }
    c[k] = n
    return true
}
`,
  'chapter-13': `package main

func tryAcquire(s chan struct{}) bool {
    select {
    case s <- struct{}{}:
        return true
    default:
        return false
    }
}

func release(s chan struct{}) {
    <-s
}
`,
  'chapter-14': `package main

import "context"

func send(ctx context.Context, out chan<- string, v string) bool {
    if ctx.Err() != nil {
        return false
    }
    select {
    case <-ctx.Done():
        return false
    case out <- v:
        return true
    }
}
`,
  'chapter-15': `package main

func fields(r, b, s string) map[string]string {
    return map[string]string{
        "request_id": r,
        "bill_id": b,
        "stage": s,
    }
}
`,
  'chapter-16': `package main

func canaryOK(rate, limit float64, ready bool) bool {
    return ready && rate <= limit
}
`,
};
