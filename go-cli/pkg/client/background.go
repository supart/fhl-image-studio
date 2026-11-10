package client

import (
	"bytes"
	"encoding/base64"
	"errors"
	"fmt"
	"image/png"
	"regexp"
	"strconv"
	"strings"
)

var ErrInvalidTransparentOutput = errors.New("invalid_transparent_output: upstream returned PNG without real alpha transparency")

func NormalizeBackgroundMode(value string) BackgroundMode {
	if strings.EqualFold(strings.TrimSpace(value), string(BackgroundModeTransparent)) {
		return BackgroundModeTransparent
	}
	return BackgroundModeStandard
}

var gptImage2FamilyPattern = regexp.MustCompile(`(?i)^gpt-image-2(?:\.(\d+))?(?:-[a-z0-9][a-z0-9._-]*)?$`)

func gptImage2Minor(modelID string) (int, bool) {
	matches := gptImage2FamilyPattern.FindStringSubmatch(strings.TrimSpace(modelID))
	if len(matches) < 2 {
		return 0, false
	}
	if matches[1] == "" {
		return 0, true
	}
	minor, err := strconv.Atoi(matches[1])
	if err != nil {
		return 0, false
	}
	return minor, true
}

func isFuzzyGPTImage25Alias(modelID string) bool {
	return strings.EqualFold(strings.TrimSpace(modelID), "gpt-image-2.5")
}

// SupportsNativeTransparency follows the GPT Image 2 minor-version contract.
// In particular, the bare gpt-image-2.5 alias is not a callable model ID.
func SupportsNativeTransparency(modelID string) bool {
	minor, ok := gptImage2Minor(modelID)
	return ok && minor >= 5 && !isFuzzyGPTImage25Alias(modelID)
}

func IsGPTImage2Model(modelID string) bool {
	model := strings.ToLower(strings.TrimSpace(modelID))
	if model == "" {
		model = ImageModel
	}
	return model == "gpt-image-2"
}

func IsGPTImage25Model(modelID string) bool {
	minor, ok := gptImage2Minor(modelID)
	return ok && minor == 5 && !isFuzzyGPTImage25Alias(modelID)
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
		return fmt.Errorf("透明 PNG 仅支持已验证的 GPT Image 2.5 及以上精确模型，当前模型 %q 不支持", strings.TrimSpace(modelID))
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
