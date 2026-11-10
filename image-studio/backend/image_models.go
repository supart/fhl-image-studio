package backend

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/yuanhua/image-gptcodex/pkg/client"
)

const imageModelsMaxBody = 1 << 20

var gptImage2FamilyPattern = regexp.MustCompile(`(?i)^gpt-image-2(?:\.(\d+))?(?:-[a-z0-9][a-z0-9._-]*)?$`)
var nonImageModelNamePattern = regexp.MustCompile(`(?i)(?:embedding|embed|audio|speech|moderation|rerank|transcri(?:be|ption)|tts|whisper)`)

var imageModelsCredentialPattern = regexp.MustCompile(`(?i)(?:\b(?:sk|msk)-[A-Za-z0-9._-]{4,}\b|\bBearer\s+[^\s,;"']+)`)

type ImageModelInfo struct {
	ID                   string `json:"id"`
	Description          string `json:"description"`
	ImageCapable         bool   `json:"imageCapable"`
	SupportsGenerations  bool   `json:"supportsGenerations"`
	SupportsEdits        bool   `json:"supportsEdits"`
	SupportsTransparency bool   `json:"supportsTransparency"`
	Available            bool   `json:"available"`
	DisabledReason       string `json:"disabledReason,omitempty"`
}

type ListImageModelsOptions struct {
	APIKey    string `json:"apiKey"`
	BaseURL   string `json:"baseURL"`
	ProxyMode string `json:"proxyMode"`
	ProxyURL  string `json:"proxyURL"`
}

type ListImageModelsResult struct {
	ModelCount int              `json:"modelCount"`
	Models     []ImageModelInfo `json:"models"`
}

type imageModelsResponse struct {
	Data []json.RawMessage `json:"data"`
}

func (s *Service) ListImageModels(opts ListImageModelsOptions) (ListImageModelsResult, error) {
	parent, finishOperation, err := s.beginOperation(true)
	if err != nil {
		return ListImageModelsResult{}, err
	}
	defer finishOperation()
	releaseNetwork, err := s.jobManager.acquireNetwork(parent)
	if err != nil {
		return ListImageModelsResult{}, err
	}
	defer releaseNetwork()
	return listImageModels(parent, opts)
}

func listImageModels(parent context.Context, opts ListImageModelsOptions) (ListImageModelsResult, error) {
	apiKey := strings.TrimSpace(opts.APIKey)
	if apiKey == "" {
		return ListImageModelsResult{}, fmt.Errorf("API Key 不能为空")
	}
	baseURL, err := client.ValidateBaseURL(opts.BaseURL)
	if err != nil {
		return ListImageModelsResult{}, err
	}
	reqCtx, cancel := context.WithTimeout(parent, probeUpstreamTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(reqCtx, http.MethodGet, imageModelsEndpoint(baseURL), nil)
	if err != nil {
		return ListImageModelsResult{}, fmt.Errorf("构造生图模型请求失败: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", client.UserAgent())
	transport, err := client.NewHTTPTransport(client.ProxyConfig{Mode: opts.ProxyMode, URL: opts.ProxyURL})
	if err != nil {
		return ListImageModelsResult{}, err
	}
	resp, err := (&http.Client{Timeout: probeUpstreamTimeout, Transport: transport}).Do(req)
	if err != nil {
		return ListImageModelsResult{}, fmt.Errorf("连接生图模型上游失败: %w", err)
	}
	defer resp.Body.Close()
	body, readErr := io.ReadAll(io.LimitReader(resp.Body, imageModelsMaxBody+1))
	if len(body) > imageModelsMaxBody {
		return ListImageModelsResult{}, fmt.Errorf("上游 /v1/models 响应超过 1 MiB 限制")
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return ListImageModelsResult{}, fmt.Errorf("上游 /v1/models 返回 %d: %s", resp.StatusCode, summarizeImageModelsError(body, apiKey))
	}
	if readErr != nil {
		return ListImageModelsResult{}, fmt.Errorf("读取生图模型响应失败: %w", readErr)
	}
	var parsed imageModelsResponse
	if err := json.Unmarshal(body, &parsed); err != nil {
		return ListImageModelsResult{}, fmt.Errorf("上游 /v1/models 返回的 JSON 无效: %w", err)
	}
	if parsed.Data == nil {
		return ListImageModelsResult{}, fmt.Errorf("上游 /v1/models 响应缺少 data 数组")
	}
	models := filterImageModels(parsed.Data)
	return ListImageModelsResult{ModelCount: len(parsed.Data), Models: models}, nil
}

func imageModelsEndpoint(baseURL string) string {
	root := strings.TrimRight(strings.TrimSpace(baseURL), "/")
	for strings.HasSuffix(strings.ToLower(root), "/v1") {
		root = strings.TrimRight(root[:len(root)-3], "/")
	}
	return root + "/v1/models"
}

func filterImageModels(entries []json.RawMessage) []ImageModelInfo {
	result := make([]ImageModelInfo, 0, len(entries))
	seen := make(map[string]struct{}, len(entries))
	for _, raw := range entries {
		var item map[string]any
		if json.Unmarshal(raw, &item) != nil {
			continue
		}
		id, ok := cleanImageModelID(item["id"])
		if !ok {
			continue
		}
		seenID := strings.ToLower(id)
		if _, exists := seen[seenID]; exists {
			continue
		}
		keyword := imageModelKeywordMatch(id)
		explicit := explicitImageCapability(item)
		family := isGPTImage2FamilyID(id)
		if nonImageModelNamePattern.MatchString(id) && !explicit {
			continue
		}
		if !family {
			if declaresImageInput(item) && !explicit {
				continue
			}
			if !keyword && !explicit {
				continue
			}
			if knownNonImageModel(id, item) && !explicit {
				continue
			}
		}
		seen[seenID] = struct{}{}

		imageCapable := true
		if declared, ok := booleanField(item, "imageCapable", "image_capable"); ok {
			imageCapable = declared
		} else if knownNonImageModel(id, item) || (declaresImageInput(item) && !explicit) {
			imageCapable = false
		}
		supportsGenerations := true
		if declared, ok := booleanField(item, "supportsGenerations", "supports_generations"); ok {
			supportsGenerations = declared
		}
		supportsEdits := true
		if declared, ok := booleanField(item, "supportsEdits", "supports_edits"); ok {
			supportsEdits = declared
		}
		available := imageCapable && supportsGenerations
		disabledReason := ""
		if declared, ok := booleanField(item, "available", "isAvailable", "is_available"); ok && !declared {
			available = false
			disabledReason = "Provider 标记为不可用"
		}
		if !imageCapable {
			available = false
			disabledReason = "Provider 未声明图像生成能力"
		} else if !supportsGenerations {
			available = false
			disabledReason = "Provider 不支持图像生成"
		}
		if strings.EqualFold(id, "gpt-image-2.5") {
			available = false
			disabledReason = "不可调用的模糊模型别名"
		}
		supportsTransparency := false
		minor, hasMinor := gptImage2Minor(id)
		if hasMinor && minor >= 5 {
			supportsTransparency = true
			if declared, ok := booleanField(item, "supportsTransparency", "supports_transparency"); ok && !declared {
				supportsTransparency = false
			}
		}
		if !available {
			supportsTransparency = false
		}
		result = append(result, ImageModelInfo{
			ID:                   id,
			Description:          imageModelDescription(id),
			ImageCapable:         imageCapable,
			SupportsGenerations:  supportsGenerations,
			SupportsEdits:        supportsEdits,
			SupportsTransparency: supportsTransparency,
			Available:            available,
			DisabledReason:       disabledReason,
		})
	}
	sort.SliceStable(result, func(i, j int) bool {
		left := imageModelKeywordMatch(result[i].ID)
		right := imageModelKeywordMatch(result[j].ID)
		return left && !right
	})
	return result
}

func isGPTImage2FamilyID(id string) bool {
	return gptImage2FamilyPattern.MatchString(strings.TrimSpace(id))
}

func gptImage2Minor(id string) (int, bool) {
	matches := gptImage2FamilyPattern.FindStringSubmatch(strings.TrimSpace(id))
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

func cleanImageModelID(value any) (string, bool) {
	id, ok := value.(string)
	if !ok {
		return "", false
	}
	id = strings.TrimSpace(id)
	if id == "" || utf8.RuneCountInString(id) > 128 {
		return "", false
	}
	for _, r := range id {
		if unicode.IsControl(r) {
			return "", false
		}
	}
	return id, true
}

func imageModelKeywordMatch(id string) bool {
	lower := strings.ToLower(id)
	return strings.Contains(lower, "image") || strings.Contains(lower, "dall") || strings.Contains(lower, "imagen")
}

func knownNonImageModel(id string, item map[string]any) bool {
	lower := strings.ToLower(id)
	for _, prefix := range []string{"text-", "embedding", "text_embedding", "whisper", "audio", "tts-", "moderation", "omni-moderation", "rerank"} {
		if strings.HasPrefix(lower, prefix) {
			return true
		}
	}
	for _, key := range []string{"type", "model_type", "object"} {
		if value, ok := item[key].(string); ok {
			v := strings.ToLower(strings.TrimSpace(value))
			if v == "text" || v == "text_model" || v == "text-model" || v == "language_model" || v == "language-model" || v == "chat" || strings.Contains(v, "embedding") || strings.Contains(v, "moderation") || strings.Contains(v, "audio") || strings.Contains(v, "speech") || strings.Contains(v, "rerank") {
				return true
			}
		}
	}
	return false
}

func booleanField(item map[string]any, keys ...string) (bool, bool) {
	for _, key := range keys {
		value, ok := item[key]
		if !ok {
			continue
		}
		declared, ok := value.(bool)
		if ok {
			return declared, true
		}
	}
	return false, false
}

func explicitImageCapability(item map[string]any) bool {
	for _, key := range []string{"type", "model_type"} {
		value, ok := item[key]
		if ok && imageTypeCapabilityValue(value) {
			return true
		}
	}
	for _, key := range []string{"output_modalities", "output_types", "output_type"} {
		value, ok := item[key]
		if ok && imageOutputCapabilityValue(value) {
			return true
		}
	}
	for _, key := range []string{"modality", "modalities", "capabilities", "endpoints", "supported_endpoints"} {
		value, ok := item[key]
		if ok && imageGenerationCapabilityValue(value) {
			return true
		}
	}
	return false
}

func declaresImageInput(item map[string]any) bool {
	for _, key := range []string{"input_modality", "input_modalities", "input_types", "input_type"} {
		value, ok := item[key]
		if ok && imageOutputCapabilityValue(value) {
			return true
		}
	}
	return false
}

func imageGenerationMarker(value string) bool {
	text := strings.ToLower(value)
	return strings.Contains(text, "image_generation") ||
		strings.Contains(text, "image-generation") ||
		strings.Contains(text, "image generation") ||
		strings.Contains(text, "image_edit") ||
		strings.Contains(text, "image-edit") ||
		strings.Contains(text, "image editing") ||
		strings.Contains(text, "images/generations") ||
		strings.Contains(text, "images/edits")
}

func imageGenerationCapabilityValue(value any) bool {
	switch typed := value.(type) {
	case string:
		return imageGenerationMarker(typed)
	case []any:
		for _, entry := range typed {
			if imageGenerationCapabilityValue(entry) {
				return true
			}
		}
	case map[string]any:
		for childKey, entry := range typed {
			if imageGenerationMarker(childKey) {
				if enabled, ok := entry.(bool); !ok || enabled {
					return true
				}
			}
			if imageGenerationCapabilityValue(entry) {
				return true
			}
		}
	}
	return false
}

func imageTypeCapabilityValue(value any) bool {
	if imageGenerationCapabilityValue(value) {
		return true
	}
	text, ok := value.(string)
	if !ok {
		return false
	}
	normalized := strings.ToLower(strings.TrimSpace(text))
	return normalized == "image" || normalized == "image_model" || normalized == "image-model"
}

func imageOutputCapabilityValue(value any) bool {
	if imageGenerationCapabilityValue(value) {
		return true
	}
	switch typed := value.(type) {
	case string:
		normalized := strings.ToLower(strings.TrimSpace(typed))
		return normalized == "image" || normalized == "images"
	case []any:
		for _, entry := range typed {
			if imageOutputCapabilityValue(entry) {
				return true
			}
		}
	case map[string]any:
		for childKey, entry := range typed {
			if strings.EqualFold(childKey, "image") || strings.EqualFold(childKey, "images") {
				if enabled, ok := entry.(bool); !ok || enabled {
					return true
				}
			}
			if imageOutputCapabilityValue(entry) {
				return true
			}
		}
	}
	return false
}

func summarizeImageModelsError(body []byte, apiKey string) string {
	summary := summarizeProbeBody(body)
	if key := strings.TrimSpace(apiKey); key != "" {
		summary = strings.ReplaceAll(summary, key, "[redacted]")
	}
	return imageModelsCredentialPattern.ReplaceAllString(summary, "[redacted]")
}

func isNativeTransparentImageModel(id string) bool {
	minor, ok := gptImage2Minor(id)
	return ok && minor >= 5 && !strings.EqualFold(strings.TrimSpace(id), "gpt-image-2.5")
}

func imageModelDescription(id string) string {
	switch strings.ToLower(id) {
	case "gpt-image-2.5-flare":
		return "速度优先，适合批量生成和快速迭代。"
	case "gpt-image-2.5-sunburst":
		return "高精度，适合精细编辑、复杂细节和原生透明 PNG。"
	case "gpt-image-2":
		return "兼容原有 V2.0 工作方式，支持旧版稳定流程。"
	default:
		return "Provider 返回的图像模型"
	}
}
