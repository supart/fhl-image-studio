package client

import (
	"bytes"
	"encoding/base64"
	"errors"
	"fmt"
	"image/png"
	"strings"
)

var ErrInvalidTransparentOutput = errors.New("invalid_transparent_output: upstream returned PNG without real alpha transparency")

func NormalizeBackgroundMode(value string) BackgroundMode {
	if strings.EqualFold(strings.TrimSpace(value), string(BackgroundModeTransparent)) {
		return BackgroundModeTransparent
	}
	return BackgroundModeStandard
}

// SupportsNativeTransparency is deliberately exact. In particular,
// gpt-image-2.5 is not a callable model ID and must never be treated as one.
func SupportsNativeTransparency(modelID string) bool {
	switch strings.ToLower(strings.TrimSpace(modelID)) {
	case "gpt-image-2.5-flare", "gpt-image-2.5-sunburst":
		return true
	default:
		return false
	}
}

func IsGPTImage2Model(modelID string) bool {
	model := strings.ToLower(strings.TrimSpace(modelID))
	if model == "" {
		model = ImageModel
	}
	return model == "gpt-image-2"
}

func IsGPTImage25Model(modelID string) bool {
	switch strings.ToLower(strings.TrimSpace(modelID)) {
	case "gpt-image-2.5-flare", "gpt-image-2.5-sunburst":
		return true
	default:
		return false
	}
}

func SupportsExactImageSize(modelID string) bool {
	return IsGPTImage2Model(modelID) || IsGPTImage25Model(modelID)
}

func SupportsLegacyMultiReference(modelID string) bool {
	return IsGPTImage2Model(modelID)
}

func ValidateBackgroundMode(modelID string, mode BackgroundMode) error {
	if NormalizeBackgroundMode(string(mode)) != BackgroundModeTransparent {
		return nil
	}
	if !SupportsNativeTransparency(modelID) {
		return fmt.Errorf("透明 PNG 仅支持已验证的 gpt-image-2.5-flare 或 gpt-image-2.5-sunburst，当前模型 %q 不支持", strings.TrimSpace(modelID))
	}
	return nil
}

func ValidateBackgroundAPIMode(apiMode APIMode, mode BackgroundMode) error {
	if NormalizeBackgroundMode(string(mode)) != BackgroundModeTransparent {
		return nil
	}
	switch apiMode {
	case "", APIModeResponses, APIModeImages:
		return nil
	default:
		return fmt.Errorf("透明 PNG 仅支持 FHL Images API 或 Responses API，当前 API 模式 %q 不支持", apiMode)
	}
}

func PromptForBackground(prompt string, mode BackgroundMode) string {
	if NormalizeBackgroundMode(string(mode)) != BackgroundModeTransparent {
		return prompt
	}
	if strings.TrimSpace(prompt) == "" {
		return prompt
	}
	if strings.Contains(prompt, TransparentPromptSuffix) {
		return prompt
	}
	return prompt + "\n\n" + TransparentPromptSuffix
}

// ValidateTransparentPNGBase64 checks the actual decoded pixels, not merely
// the file extension or a prompt claim. A valid transparent result must have
// both visible pixels and at least one non-opaque pixel.
func ValidateTransparentPNGBase64(encoded string) error {
	raw, err := base64.StdEncoding.DecodeString(strings.TrimSpace(encoded))
	if err != nil {
		return fmt.Errorf("%w: invalid base64: %v", ErrInvalidTransparentOutput, err)
	}
	if len(raw) < 8 || string(raw[:8]) != "\x89PNG\r\n\x1a\n" {
		return fmt.Errorf("%w: result is not a PNG", ErrInvalidTransparentOutput)
	}
	img, err := png.Decode(bytes.NewReader(raw))
	if err != nil {
		return fmt.Errorf("%w: invalid PNG: %v", ErrInvalidTransparentOutput, err)
	}
	if img.Bounds().Empty() {
		return fmt.Errorf("%w: empty image", ErrInvalidTransparentOutput)
	}
	visible := false
	transparent := false
	for y := img.Bounds().Min.Y; y < img.Bounds().Max.Y && (!visible || !transparent); y++ {
		for x := img.Bounds().Min.X; x < img.Bounds().Max.X; x++ {
			_, _, _, alpha := img.At(x, y).RGBA()
			if alpha > 0 {
				visible = true
			}
			if alpha < 0xffff {
				transparent = true
			}
			if visible && transparent {
				break
			}
		}
	}
	if !visible || !transparent {
		return fmt.Errorf("%w: image must contain visible and non-opaque pixels", ErrInvalidTransparentOutput)
	}
	return nil
}
