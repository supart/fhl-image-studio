package client

import "testing"

func TestFHLEndpointMigration(t *testing.T) {
	const old = "https://www.fhl.mom"
	for _, raw := range []string{old, " HTTPS://WWW.FHL.MOM/v1/ ", FHLBaseURL + "/v1/"} {
		base := CanonicalFHLBaseURL(raw, true)
		for _, path := range []string{"/v1/models", "/v1/images/generations", "/v1/images/edits", "/v1/responses"} {
			if got := openAIAPIEndpoint(base, path); got != "https://www.007.team"+path {
				t.Fatalf("base %q: got %q", raw, got)
			}
		}
	}
	for _, raw := range []string{old + "/tenant", old + ".example", old + ":8443", old + "?tenant=1"} {
		if got := CanonicalFHLBaseURL(raw, true); got != raw {
			t.Errorf("changed custom endpoint %q", raw)
		}
	}
	if CanonicalFHLBaseURL(old, false) != old {
		t.Fatal("explicit base was migrated outside configuration load")
	}
}

func TestValidateBaseURL(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		raw     string
		want    string
		wantErr bool
	}{
		{name: "https ok", raw: " https://relay.example.com/ ", want: "https://relay.example.com"},
		{name: "http localhost ok", raw: "http://localhost:8787/api", want: "http://localhost:8787/api"},
		{name: "http loopback ip ok", raw: "http://127.0.0.1:8080", want: "http://127.0.0.1:8080"},
		{name: "http remote rejected", raw: "http://relay.example.com", wantErr: true},
		{name: "missing scheme rejected", raw: "relay.example.com", wantErr: true},
		{name: "empty rejected", raw: "  ", wantErr: true},
	}
	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			got, err := ValidateBaseURL(tt.raw)
			if tt.wantErr {
				if err == nil {
					t.Fatalf("expected error, got success %q", got)
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if got != tt.want {
				t.Fatalf("got %q, want %q", got, tt.want)
			}
		})
	}
}
