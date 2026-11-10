package backend

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestFilterImageModelsKeepsGPTImage2FamilyAndDisablesUnsupportedEntries(t *testing.T) {
	entries := []json.RawMessage{
		json.RawMessage(`{"id":"gpt-5.6-sol"}`),
		json.RawMessage(`{"id":"custom-render","type":"image_generation"}`),
		json.RawMessage(`{"id":"gpt-image-2.5"}`),
		json.RawMessage(`{"id":"gpt-image-2"}`),
		json.RawMessage(`{"id":"gpt-image-2.5-flare"}`),
		json.RawMessage(`{"id":"gpt-image-2.5-sunburst"}`),
		json.RawMessage(`{"id":"gpt-image-2.6-sunburst","supportsTransparency":true}`),
		json.RawMessage(`{"id":"gpt-image-2.7-preview","supportsGenerations":false}`),
		json.RawMessage(`{"id":"gpt-image-2.6-embedding"}`),
		json.RawMessage(`{"id":"gpt-image-2.5-flare"}`),
		json.RawMessage(`{"id":"GPT-IMAGE-2.5-FLARE"}`),
		json.RawMessage(`{"id":"imagen-pro"}`),
		json.RawMessage(`{"id":"text-image-not-a-generator","type":"text"}`),
		json.RawMessage(`{"id":"vendor-image-helper","model_type":"text"}`),
		json.RawMessage(`{"id":"vision-input-only","input_modalities":["text","image"]}`),
		json.RawMessage(`{"id":"image-input-only","input_modalities":["image"],"output_modalities":["text"]}`),
		json.RawMessage(`{"id":"vision-output","output_modalities":["image"]}`),
		json.RawMessage(`{"id":"bad\u0007image"}`),
	}
	got := filterImageModels(entries)
	if len(got) != 9 {
		t.Fatalf("got %d models: %#v", len(got), got)
	}
	byID := make(map[string]ImageModelInfo, len(got))
	for _, model := range got {
		byID[strings.ToLower(model.ID)] = model
	}
	for _, id := range []string{
		"custom-render", "gpt-image-2.5", "gpt-image-2", "gpt-image-2.5-flare",
		"gpt-image-2.5-sunburst", "gpt-image-2.6-sunburst", "gpt-image-2.7-preview",
		"imagen-pro", "vision-output",
	} {
		if _, ok := byID[id]; !ok {
			t.Fatalf("model %q missing from %#v", id, got)
		}
	}
	if byID["gpt-image-2"].SupportsTransparency || byID["gpt-image-2"].Available == false {
		t.Fatalf("legacy model capabilities = %#v", byID["gpt-image-2"])
	}
	if !byID["gpt-image-2.6-sunburst"].SupportsTransparency || !byID["gpt-image-2.6-sunburst"].Available {
		t.Fatalf("2.6 model capabilities = %#v", byID["gpt-image-2.6-sunburst"])
	}
	if byID["gpt-image-2.5"].Available || byID["gpt-image-2.5"].DisabledReason == "" {
		t.Fatalf("fuzzy alias should be visible but disabled: %#v", byID["gpt-image-2.5"])
	}
	if byID["gpt-image-2.7-preview"].Available || byID["gpt-image-2.7-preview"].DisabledReason == "" {
		t.Fatalf("provider-disabled model should remain visible: %#v", byID["gpt-image-2.7-preview"])
	}
}

func TestImageCapabilityMetadataDoesNotTreatInputModalitiesAsGeneration(t *testing.T) {
	if explicitImageCapability(map[string]any{"input_modalities": []any{"text", "image"}}) {
		t.Fatal("input-only image capability must not be classified as image generation")
	}
	if !explicitImageCapability(map[string]any{"output_modalities": []any{"image"}}) {
		t.Fatal("image output modality should be classified as image generation")
	}
	if !explicitImageCapability(map[string]any{"capabilities": map[string]any{"image_generation": true}}) {
		t.Fatal("image_generation capability should be classified as image generation")
	}
}

func TestListImageModelsRequestsModelsEndpointAndDoesNotExposeKey(t *testing.T) {
	var auth string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/models" {
			t.Fatalf("path = %q", r.URL.Path)
		}
		auth = r.Header.Get("Authorization")
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"data":[{"id":"gpt-image-2"},{"id":"gpt-5.6-sol"}]}`))
	}))
	defer srv.Close()
	got, err := listImageModels(context.Background(), ListImageModelsOptions{APIKey: "sk-secret", BaseURL: srv.URL + "/v1"})
	if err != nil {
		t.Fatal(err)
	}
	if got.ModelCount != 2 || len(got.Models) != 1 || got.Models[0].ID != "gpt-image-2" {
		t.Fatalf("result = %#v", got)
	}
	if auth != "Bearer sk-secret" {
		t.Fatalf("authorization = %q", auth)
	}
	if strings.Contains(strings.Join([]string{got.Models[0].ID, got.Models[0].Description}, " "), "sk-secret") {
		t.Fatal("result leaked API key")
	}
}

func TestListImageModelsEmptyCatalogAndCancelledContext(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"data":[]}`))
	}))
	defer srv.Close()
	got, err := listImageModels(context.Background(), ListImageModelsOptions{APIKey: "test-key", BaseURL: srv.URL, ProxyMode: "none"})
	if err != nil {
		t.Fatal(err)
	}
	if got.ModelCount != 0 || len(got.Models) != 0 {
		t.Fatalf("empty catalog result = %#v", got)
	}
	cancelled, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := listImageModels(cancelled, ListImageModelsOptions{APIKey: "test-key", BaseURL: srv.URL, ProxyMode: "none"}); err == nil || !strings.Contains(strings.ToLower(err.Error()), "canceled") {
		t.Fatalf("cancelled request error = %v", err)
	}
}

func TestListImageModelsHonorsCallerTimeout(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		time.Sleep(100 * time.Millisecond)
		_, _ = w.Write([]byte(`{"data":[]}`))
	}))
	defer srv.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Millisecond)
	defer cancel()
	_, err := listImageModels(ctx, ListImageModelsOptions{APIKey: "test-key", BaseURL: srv.URL, ProxyMode: "none"})
	if err == nil || !strings.Contains(strings.ToLower(err.Error()), "deadline") {
		t.Fatalf("timeout error = %v", err)
	}
}

func TestListImageModelsUsesCustomProxy(t *testing.T) {
	var requestedURL string
	proxy := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requestedURL = r.URL.String()
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"data":[{"id":"gpt-image-2"}]}`))
	}))
	defer proxy.Close()
	got, err := listImageModels(context.Background(), ListImageModelsOptions{
		APIKey:    "test-key",
		BaseURL:   "http://127.0.0.1:1/v1",
		ProxyMode: "custom",
		ProxyURL:  proxy.URL,
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(got.Models) != 1 || got.Models[0].ID != "gpt-image-2" {
		t.Fatalf("proxy catalog result = %#v", got)
	}
	if !strings.Contains(requestedURL, "/v1/models") {
		t.Fatalf("proxy saw URL %q, want /v1/models", requestedURL)
	}
}

func TestListImageModelsRedactsProviderCredentialEcho(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
		_, _ = w.Write([]byte(`{"error":{"message":"invalid sk-secret-value and Bearer sk-other-secret"}}`))
	}))
	defer srv.Close()
	_, err := listImageModels(context.Background(), ListImageModelsOptions{APIKey: "sk-secret-value", BaseURL: srv.URL})
	if err == nil {
		t.Fatal("expected provider error")
	}
	message := err.Error()
	if strings.Contains(message, "sk-secret-value") || strings.Contains(message, "sk-other-secret") {
		t.Fatalf("credential leaked in error: %s", message)
	}
	if !strings.Contains(message, "[redacted]") {
		t.Fatalf("redaction marker missing: %s", message)
	}
}
