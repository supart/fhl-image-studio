package client

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/color"
	"image/png"
	"strings"
	"testing"
)

func transparentPNGBase64(t *testing.T, opaque bool) string {
	t.Helper()
	img := image.NewNRGBA(image.Rect(0, 0, 2, 1))
	img.SetNRGBA(0, 0, color.NRGBA{R: 255, A: 255})
	alpha := uint8(0)
	if opaque {
		alpha = 255
	}
	img.SetNRGBA(1, 0, color.NRGBA{B: 255, A: alpha})
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatal(err)
	}
	return base64.StdEncoding.EncodeToString(buf.Bytes())
}

func TestPromptForBackgroundPreservesStandardPrompt(t *testing.T) {
	const prompt = "  keep this spacing  "
	if got := PromptForBackground(prompt, BackgroundModeStandard); got != prompt {
		t.Fatalf("got %q, want %q", got, prompt)
	}
}

func TestPromptForBackgroundAppendsExactlyOnce(t *testing.T) {
	original := "  a logo with deliberate spacing  "
	got := PromptForBackground(original, BackgroundModeTransparent)
	if !strings.HasPrefix(got, original) {
		t.Fatalf("original prompt was rewritten: %q", got)
	}
	if !strings.Contains(got, TransparentPromptSuffix) {
		t.Fatal("missing transparency suffix")
	}
	if again := PromptForBackground(got, BackgroundModeTransparent); again != got {
		t.Fatalf("suffix duplicated: %q", again)
	}
}

func TestValidateTransparentPNGBase64(t *testing.T) {
	if err := ValidateTransparentPNGBase64(transparentPNGBase64(t, false)); err != nil {
		t.Fatalf("valid alpha PNG rejected: %v", err)
	}
	if err := ValidateTransparentPNGBase64(transparentPNGBase64(t, true)); err == nil || !strings.Contains(err.Error(), "invalid_transparent_output") {
		t.Fatalf("opaque PNG error = %v", err)
	}
	allTransparent := image.NewNRGBA(image.Rect(0, 0, 2, 1))
	var transparentBuf bytes.Buffer
	if err := png.Encode(&transparentBuf, allTransparent); err != nil {
		t.Fatal(err)
	}
	if err := ValidateTransparentPNGBase64(base64.StdEncoding.EncodeToString(transparentBuf.Bytes())); err == nil {
		t.Fatal("fully transparent PNG must be rejected")
	}
	fakeCheckerboard := image.NewNRGBA(image.Rect(0, 0, 2, 1))
	fakeCheckerboard.SetNRGBA(0, 0, color.NRGBA{R: 210, G: 210, B: 210, A: 255})
	fakeCheckerboard.SetNRGBA(1, 0, color.NRGBA{R: 245, G: 245, B: 245, A: 255})
	var checkerboardBuf bytes.Buffer
	if err := png.Encode(&checkerboardBuf, fakeCheckerboard); err != nil {
		t.Fatal(err)
	}
	if err := ValidateTransparentPNGBase64(base64.StdEncoding.EncodeToString(checkerboardBuf.Bytes())); err == nil {
		t.Fatal("drawn checkerboard without alpha must be rejected")
	}
	rgbImage := image.NewRGBA(image.Rect(0, 0, 1, 1))
	rgbImage.SetRGBA(0, 0, color.RGBA{R: 255, G: 255, B: 255, A: 255})
	var rgbBuf bytes.Buffer
	if err := png.Encode(&rgbBuf, rgbImage); err != nil {
		t.Fatal(err)
	}
	if err := ValidateTransparentPNGBase64(base64.StdEncoding.EncodeToString(rgbBuf.Bytes())); err == nil {
		t.Fatal("opaque RGB-like PNG must be rejected")
	}
	corruptPNG := append([]byte("\x89PNG\r\n\x1a\n"), []byte("corrupt")...)
	if err := ValidateTransparentPNGBase64(base64.StdEncoding.EncodeToString(corruptPNG)); err == nil {
		t.Fatal("corrupt PNG must be rejected")
	}
}

func TestValidateBackgroundModeRejectsLegacyAndFuzzyIDs(t *testing.T) {
	for _, id := range []string{"gpt-image-2", "gpt-image-2.5", "custom-image"} {
		if err := ValidateBackgroundMode(id, BackgroundModeTransparent); err == nil {
			t.Fatalf("model %q unexpectedly accepted", id)
		}
	}
	for _, id := range []string{"gpt-image-2.5-flare", "gpt-image-2.5-sunburst"} {
		if err := ValidateBackgroundMode(id, BackgroundModeTransparent); err != nil {
			t.Fatalf("model %q rejected: %v", id, err)
		}
	}
}

func TestImageModelCapabilitiesAreSeparated(t *testing.T) {
	if !SupportsExactImageSize("gpt-image-2") || !SupportsLegacyMultiReference("gpt-image-2") {
		t.Fatal("legacy GPT Image 2 capabilities missing")
	}
	if !SupportsExactImageSize("gpt-image-2.5-flare") || SupportsLegacyMultiReference("gpt-image-2.5-flare") {
		t.Fatal("GPT Image 2.5 capability classes overlapped with legacy multi-reference")
	}
	for _, id := range []string{"gpt-image-2.5", "gpt-image-20"} {
		if SupportsExactImageSize(id) || SupportsLegacyMultiReference(id) || SupportsNativeTransparency(id) {
			t.Fatalf("ambiguous model %q received callable capabilities", id)
		}
	}
	if !IsGPTImage25Model("gpt-image-2.5-custom") || !SupportsNativeTransparency("gpt-image-2.5-custom") || !SupportsNativeTransparency("gpt-image-2.6-sunburst") || IsGPTImage25Model("gpt-image-2.6-sunburst") {
		t.Fatal("GPT Image 2.5+ exact variants should support transparency")
	}
}

func TestGPTImageCapabilityClassifiersRemainSeparate(t *testing.T) {
	if !IsGPTImage2Model("gpt-image-2") || IsGPTImage25Model("gpt-image-2") || SupportsNativeTransparency("gpt-image-2") {
		t.Fatal("legacy GPT Image 2 capabilities overlapped with 2.5 transparency")
	}
	for _, id := range []string{"gpt-image-2.5-flare", "gpt-image-2.5-sunburst"} {
		if IsGPTImage2Model(id) || !IsGPTImage25Model(id) || !SupportsNativeTransparency(id) {
			t.Fatalf("2.5 capability classification failed for %q", id)
		}
	}
	if IsGPTImage2Model("gpt-image-2.5") || IsGPTImage25Model("gpt-image-2.5") || SupportsNativeTransparency("gpt-image-2.5") {
		t.Fatal("fuzzy gpt-image-2.5 must not receive callable capabilities")
	}
}

func TestValidateBackgroundAPIModeRejectsNonFHLProviders(t *testing.T) {
	for _, mode := range []APIMode{APIModeApimart, APIModeRunningHub} {
		if err := ValidateBackgroundAPIMode(mode, BackgroundModeTransparent); err == nil {
			t.Fatalf("API mode %q unexpectedly accepted transparency", mode)
		}
	}
	for _, mode := range []APIMode{APIModeResponses, APIModeImages} {
		if err := ValidateBackgroundAPIMode(mode, BackgroundModeTransparent); err != nil {
			t.Fatalf("API mode %q rejected transparency: %v", mode, err)
		}
	}
}
