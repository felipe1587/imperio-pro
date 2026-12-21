/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ModelResolutionContext {
  useImperio3_1?: boolean;
  /** @deprecated Legacy spelling of useImperio3_1; canonical wins. */
  useGemini3_1?: boolean;
  useLatestFlashLite?: boolean;
  useLatestFlash?: boolean;
  useImperio3_5Flash?: boolean;
  /** @deprecated Legacy spelling of useImperio3_5Flash; canonical wins. */
  useGemini3_5Flash?: boolean;
  useCustomTools?: boolean;
  hasAccessToPreview?: boolean;
  requestedModel?: string;
  releaseChannel?: string;
}

/**
 * Interface for the ModelConfigService to break circular dependencies.
 */
export interface IModelConfigService {
  getModelDefinition(modelId: string):
    | {
        tier?: string;
        family?: string;
        isPreview?: boolean;
        displayName?: string;
        features?: {
          thinking?: boolean;
          multimodalToolUse?: boolean;
        };
      }
    | undefined;

  resolveModelId(
    requestedModel: string,
    context?: ModelResolutionContext,
  ): string;

  resolveClassifierModelId(
    tier: string,
    requestedModel: string,
    context?: ModelResolutionContext,
  ): string;
}

/**
 * Interface defining the minimal configuration required for model capability checks.
 * This helps break circular dependencies between Config and models.ts.
 */
export interface ModelCapabilityContext {
  readonly modelConfigService: IModelConfigService;
  getExperimentalDynamicModelConfiguration(): boolean;
  hasLatestFlashGAAccess?(): boolean;
  hasLatestFlashLiteGAAccess?(): boolean;
  getHasAccessToPreviewModel?(): boolean;
}

export const PREVIEW_IMPERIO_MODEL = 'gemini-3-pro-preview';
export const PREVIEW_IMPERIO_3_1_MODEL = 'gemini-3.1-pro-preview';
export const PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL =
  'gemini-3.1-pro-preview-customtools';
// TODO: set to none and const once the experiment for 3_5 flash rollut can be
// cleaned up.
export let PREVIEW_IMPERIO_FLASH_MODEL = 'gemini-3-flash-preview';
export const DEFAULT_IMPERIO_MODEL = 'gemini-2.5-pro';

// Flash Tier: Base (stable GA) vs. Latest (experiment-gated GA)
export const BASE_IMPERIO_FLASH_MODEL = 'gemini-3.5-flash';
export const LATEST_IMPERIO_FLASH_MODEL = 'gemini-3.8-flash';
export const LEGACY_CCPA_FLASH_MODEL = 'gemini-3-flash';

// Backward-compatible aliases
export const DEFAULT_IMPERIO_3_5_FLASH_MODEL = BASE_IMPERIO_FLASH_MODEL;
export const SECONDARY_IMPERIO_3_5_FLASH_MODEL = LEGACY_CCPA_FLASH_MODEL;

// Flash Lite Tier: Base (stable GA) vs. Latest (experiment-gated GA)
export const BASE_IMPERIO_FLASH_LITE_MODEL = 'gemini-3.1-flash-lite';
export const LATEST_IMPERIO_FLASH_LITE_MODEL = 'gemini-3.5-flash-lite';

// Runtime active defaults (mutated when experiment flags are evaluated)
export let DEFAULT_IMPERIO_FLASH_MODEL = BASE_IMPERIO_FLASH_MODEL;
export let DEFAULT_IMPERIO_FLASH_LITE_MODEL = BASE_IMPERIO_FLASH_LITE_MODEL;

export function setFlashModels(preview: string, defaultFlash: string) {
  PREVIEW_IMPERIO_FLASH_MODEL = preview;
  DEFAULT_IMPERIO_FLASH_MODEL = defaultFlash;
}

export function setFlashLiteModel(defaultFlashLite: string) {
  DEFAULT_IMPERIO_FLASH_LITE_MODEL = defaultFlashLite;
}

/**
 * Resets the mutated model constants to their baseline defaults.
 * For use in test cleanup to prevent cross-test state leakage.
 */
export function resetModelsForTesting() {
  PREVIEW_IMPERIO_FLASH_MODEL = 'gemini-3-flash-preview';
  DEFAULT_IMPERIO_FLASH_MODEL = BASE_IMPERIO_FLASH_MODEL;
  DEFAULT_IMPERIO_FLASH_LITE_MODEL = BASE_IMPERIO_FLASH_LITE_MODEL;
}

/** @deprecated Gemini 3.1 Flash Lite is now GA. Use DEFAULT_IMPERIO_FLASH_LITE_MODEL. */
export const PREVIEW_IMPERIO_FLASH_LITE_MODEL = 'none';

export const GEMMA_4_31B_IT_MODEL = 'gemma-4-31b-it';
export const GEMMA_4_26B_A4B_IT_MODEL = 'gemma-4-26b-a4b-it';

export const VALID_IMPERIO_MODELS = new Set([
  PREVIEW_IMPERIO_MODEL,
  PREVIEW_IMPERIO_3_1_MODEL,
  PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL,
  PREVIEW_IMPERIO_FLASH_MODEL,
  PREVIEW_IMPERIO_FLASH_LITE_MODEL,
  DEFAULT_IMPERIO_MODEL,
  DEFAULT_IMPERIO_FLASH_MODEL,
  DEFAULT_IMPERIO_3_5_FLASH_MODEL,
  SECONDARY_IMPERIO_3_5_FLASH_MODEL,
  DEFAULT_IMPERIO_FLASH_LITE_MODEL,
  BASE_IMPERIO_FLASH_MODEL,
  LATEST_IMPERIO_FLASH_MODEL,
  LEGACY_CCPA_FLASH_MODEL,
  BASE_IMPERIO_FLASH_LITE_MODEL,
  LATEST_IMPERIO_FLASH_LITE_MODEL,

  GEMMA_4_31B_IT_MODEL,
  GEMMA_4_26B_A4B_IT_MODEL,
]);

export interface BackendMappingContext {
  hasLatestFlashGAAccess?: () => boolean;
  hasLatestFlashLiteGAAccess?: () => boolean;
}

/**
 * Dynamically maps model IDs for outbound backend requests:
 * - When LATEST_FLASH_GA_LAUNCHED is true: rewrites BASE_IMPERIO_FLASH_MODEL ('gemini-3.5-flash')
 *   and LEGACY_CCPA_FLASH_MODEL ('gemini-3-flash') -> LATEST_IMPERIO_FLASH_MODEL ('gemini-3.8-flash').
 * - When LATEST_FLASH_GA_LAUNCHED is false on Code Assist (CCPA): maps 'gemini-3.5-flash' -> 'gemini-3-flash'.
 * - When LATEST_FLASH_LITE_GA_LAUNCHED is true: rewrites BASE_IMPERIO_FLASH_LITE_MODEL ('gemini-3.1-flash-lite')
 *   -> LATEST_IMPERIO_FLASH_LITE_MODEL ('gemini-3.5-flash-lite').
 */
export function getBackendModelMappings(
  context?: BackendMappingContext,
  isCodeAssistBackend: boolean = true,
): Record<string, string> {
  const mappings: Record<string, string> = {};
  const useLatestFlash = context?.hasLatestFlashGAAccess?.() ?? false;
  const useLatestFlashLite = context?.hasLatestFlashLiteGAAccess?.() ?? false;

  if (useLatestFlash) {
    mappings[BASE_IMPERIO_FLASH_MODEL] = LATEST_IMPERIO_FLASH_MODEL;
    mappings[LEGACY_CCPA_FLASH_MODEL] = LATEST_IMPERIO_FLASH_MODEL;
  } else if (isCodeAssistBackend) {
    mappings[BASE_IMPERIO_FLASH_MODEL] = LEGACY_CCPA_FLASH_MODEL;
  }

  if (useLatestFlashLite) {
    mappings[BASE_IMPERIO_FLASH_LITE_MODEL] = LATEST_IMPERIO_FLASH_LITE_MODEL;
  }

  return mappings;
}

/** @deprecated Use IMPERIO_MODEL_ALIAS_AUTO instead. */
export const PREVIEW_IMPERIO_MODEL_AUTO = 'auto-gemini-3';
/** @deprecated Use IMPERIO_MODEL_ALIAS_AUTO instead. */
export const DEFAULT_IMPERIO_MODEL_AUTO = 'auto-gemini-2.5';

// Model aliases for user convenience.
export const IMPERIO_MODEL_ALIAS_AUTO = 'auto';
export const IMPERIO_MODEL_ALIAS_PRO = 'pro';
export const IMPERIO_MODEL_ALIAS_FLASH = 'flash';
export const IMPERIO_MODEL_ALIAS_FLASH_LITE = 'flash-lite';

export const DEFAULT_IMPERIO_EMBEDDING_MODEL = 'gemini-embedding-001';

// Cap the thinking at 8192 to prevent run-away thinking loops.
export const DEFAULT_THINKING_MODE = 8192;

export function getAutoModelDescription(
  hasAccessToPreview: boolean,
  useImperio3_1: boolean = false,
  useLatestFlash: boolean = false,
) {
  const proModel = hasAccessToPreview
    ? useImperio3_1
      ? PREVIEW_IMPERIO_3_1_MODEL
      : PREVIEW_IMPERIO_MODEL
    : DEFAULT_IMPERIO_MODEL;
  const flashModel = hasAccessToPreview
    ? useLatestFlash
      ? LATEST_IMPERIO_FLASH_MODEL
      : PREVIEW_IMPERIO_FLASH_MODEL
    : DEFAULT_IMPERIO_FLASH_MODEL;
  return `Let Imperio Pro decide the best model for the task: ${getDisplayString(proModel)}, ${getDisplayString(flashModel)}`;
}

/**
 * Resolves the requested model alias (e.g., 'auto', 'pro', 'flash', 'flash-lite')
 * to a concrete model name.
 *
 * @param requestedModel The model alias or concrete model name requested by the user.
 * @param useImperio3_1 Whether to use Gemini 3.1 Pro Preview for auto/pro aliases.
 * @param useCustomToolModel Whether to use the custom tool model.
 * @param hasAccessToPreview Whether the user has access to preview models.
 * @param config Optional config object for dynamic model configuration.
 * @param useLatestFlash Whether to use the latest Flash GA model.
 * @param useLatestFlashLite Whether to use the latest Flash Lite GA model.
 * @returns The resolved concrete model name.
 */
export function resolveModel(
  requestedModel: string,
  useImperio3_1: boolean = false,
  useCustomToolModel: boolean = false,
  hasAccessToPreview: boolean = true,
  config?: ModelCapabilityContext,
  useLatestFlash: boolean = false,
  useLatestFlashLite: boolean = false,
): string {
  // Defensive check against non-string inputs at runtime
  const normalizedModel = Array.isArray(requestedModel)
    ? String(requestedModel.at(-1) ?? '').trim() || ''
    : typeof requestedModel !== 'string'
      ? String(requestedModel ?? '').trim() || ''
      : requestedModel.trim() || '';

  const effectiveUseLatestFlash =
    useLatestFlash || (config?.hasLatestFlashGAAccess?.() ?? false);
  const effectiveUseLatestFlashLite =
    useLatestFlashLite || (config?.hasLatestFlashLiteGAAccess?.() ?? false);

  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    const resolved = config.modelConfigService.resolveModelId(normalizedModel, {
      useImperio3_1,
      useCustomTools: useCustomToolModel,
      hasAccessToPreview,
      useLatestFlash: effectiveUseLatestFlash,
      useLatestFlashLite: effectiveUseLatestFlashLite,
    });

    if (!hasAccessToPreview && isPreviewModel(resolved, config)) {
      // Fallback for unknown preview models.
      if (resolved.includes('flash-lite')) {
        return effectiveUseLatestFlashLite
          ? LATEST_IMPERIO_FLASH_LITE_MODEL
          : BASE_IMPERIO_FLASH_LITE_MODEL;
      }
      if (resolved.includes('flash')) {
        return effectiveUseLatestFlash
          ? LATEST_IMPERIO_FLASH_MODEL
          : BASE_IMPERIO_FLASH_MODEL;
      }
      return DEFAULT_IMPERIO_MODEL;
    }

    return resolved;
  }

  let resolved: string;
  switch (normalizedModel) {
    case IMPERIO_MODEL_ALIAS_AUTO:
    case IMPERIO_MODEL_ALIAS_PRO: {
      if (!hasAccessToPreview) {
        resolved = DEFAULT_IMPERIO_MODEL;
        break;
      }
      // fallthrough
    }
    case PREVIEW_IMPERIO_MODEL:
    case PREVIEW_IMPERIO_MODEL_AUTO: {
      if (useImperio3_1) {
        resolved = useCustomToolModel
          ? PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL
          : PREVIEW_IMPERIO_3_1_MODEL;
      } else {
        resolved = PREVIEW_IMPERIO_MODEL;
      }
      break;
    }
    case DEFAULT_IMPERIO_MODEL_AUTO: {
      resolved = DEFAULT_IMPERIO_MODEL;
      break;
    }
    case IMPERIO_MODEL_ALIAS_FLASH: {
      resolved = effectiveUseLatestFlash
        ? LATEST_IMPERIO_FLASH_MODEL
        : PREVIEW_IMPERIO_FLASH_MODEL;
      break;
    }
    case IMPERIO_MODEL_ALIAS_FLASH_LITE: {
      resolved = effectiveUseLatestFlashLite
        ? LATEST_IMPERIO_FLASH_LITE_MODEL
        : BASE_IMPERIO_FLASH_LITE_MODEL;
      break;
    }
    default: {
      resolved = normalizedModel;
      break;
    }
  }

  if (resolved === 'none') {
    return effectiveUseLatestFlashLite
      ? LATEST_IMPERIO_FLASH_LITE_MODEL
      : BASE_IMPERIO_FLASH_LITE_MODEL;
  }

  if (
    effectiveUseLatestFlash &&
    isPromotableFlashModel(resolved) &&
    normalizedModel !== PREVIEW_IMPERIO_FLASH_MODEL
  ) {
    return LATEST_IMPERIO_FLASH_MODEL;
  }

  if (effectiveUseLatestFlashLite && isPromotableFlashLiteModel(resolved)) {
    return LATEST_IMPERIO_FLASH_LITE_MODEL;
  }

  if (!hasAccessToPreview && isPreviewModel(resolved)) {
    // Downgrade to stable models if user lacks preview access.
    switch (resolved) {
      case PREVIEW_IMPERIO_FLASH_MODEL:
        return effectiveUseLatestFlash
          ? LATEST_IMPERIO_FLASH_MODEL
          : BASE_IMPERIO_FLASH_MODEL;
      case PREVIEW_IMPERIO_MODEL:
      case PREVIEW_IMPERIO_3_1_MODEL:
      case PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL:
        return DEFAULT_IMPERIO_MODEL;
      default:
        // Fallback for unknown preview models, preserving original logic.
        if (resolved.includes('flash-lite')) {
          return effectiveUseLatestFlashLite
            ? LATEST_IMPERIO_FLASH_LITE_MODEL
            : BASE_IMPERIO_FLASH_LITE_MODEL;
        }
        if (resolved.includes('flash')) {
          return effectiveUseLatestFlash
            ? LATEST_IMPERIO_FLASH_MODEL
            : BASE_IMPERIO_FLASH_MODEL;
        }
        return DEFAULT_IMPERIO_MODEL;
    }
  }

  return resolved;
}

function isPromotableFlashModel(model: string): boolean {
  // Keep explicit versioned model IDs intact so callers can pin newer or older
  // Flash models. Rollout remapping only applies to known aliases/backend IDs.
  return (
    model === DEFAULT_IMPERIO_FLASH_MODEL ||
    model === PREVIEW_IMPERIO_FLASH_MODEL ||
    model === DEFAULT_IMPERIO_3_5_FLASH_MODEL ||
    model === SECONDARY_IMPERIO_3_5_FLASH_MODEL ||
    model === IMPERIO_MODEL_ALIAS_FLASH ||
    model === BASE_IMPERIO_FLASH_MODEL ||
    model === LEGACY_CCPA_FLASH_MODEL
  );
}

function isPromotableFlashLiteModel(model: string): boolean {
  return (
    model === DEFAULT_IMPERIO_FLASH_LITE_MODEL ||
    model === BASE_IMPERIO_FLASH_LITE_MODEL ||
    model === IMPERIO_MODEL_ALIAS_FLASH_LITE
  );
}

/**
 * Resolves the appropriate model based on the classifier's decision.
 *
 * @param requestedModel The current requested model (e.g. auto).
 * @param modelAlias The alias selected by the classifier ('flash' or 'pro').
 * @param useImperio3_1 Whether to use Gemini 3.1 Pro Preview.
 * @param useCustomToolModel Whether to use the custom tool model.
 * @param config Optional config object for dynamic model configuration.
 * @returns The resolved concrete model name.
 */
export function resolveClassifierModel(
  requestedModel: string,
  modelAlias: string,
  useImperio3_1: boolean = false,
  useCustomToolModel: boolean = false,
  hasAccessToPreview: boolean = true,
  config?: ModelCapabilityContext,
  useLatestFlash: boolean = false,
  useLatestFlashLite: boolean = false,
): string {
  const effectiveUseLatestFlash =
    useLatestFlash || (config?.hasLatestFlashGAAccess?.() ?? false);
  const effectiveUseLatestFlashLite =
    useLatestFlashLite || (config?.hasLatestFlashLiteGAAccess?.() ?? false);
  const effectiveHasAccessToPreview =
    hasAccessToPreview || (config?.getHasAccessToPreviewModel?.() ?? false);

  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    return config.modelConfigService.resolveClassifierModelId(
      modelAlias,
      requestedModel,
      {
        useImperio3_1,
        useCustomTools: useCustomToolModel,
        hasAccessToPreview: effectiveHasAccessToPreview,
        useLatestFlash: effectiveUseLatestFlash,
        useLatestFlashLite: effectiveUseLatestFlashLite,
      },
    );
  }

  if (modelAlias === IMPERIO_MODEL_ALIAS_FLASH) {
    if (
      requestedModel === DEFAULT_IMPERIO_MODEL_AUTO ||
      requestedModel === DEFAULT_IMPERIO_MODEL
    ) {
      return effectiveUseLatestFlash
        ? LATEST_IMPERIO_FLASH_MODEL
        : BASE_IMPERIO_FLASH_MODEL;
    }
    if (
      requestedModel === PREVIEW_IMPERIO_MODEL_AUTO ||
      requestedModel === PREVIEW_IMPERIO_MODEL ||
      requestedModel === IMPERIO_MODEL_ALIAS_AUTO
    ) {
      if (effectiveUseLatestFlash) {
        return LATEST_IMPERIO_FLASH_MODEL;
      }
      return effectiveHasAccessToPreview
        ? PREVIEW_IMPERIO_FLASH_MODEL
        : BASE_IMPERIO_FLASH_MODEL;
    }
    return resolveModel(
      IMPERIO_MODEL_ALIAS_FLASH,
      false,
      false,
      effectiveHasAccessToPreview,
      config,
      effectiveUseLatestFlash,
      effectiveUseLatestFlashLite,
    );
  }

  if (modelAlias === IMPERIO_MODEL_ALIAS_FLASH_LITE) {
    return resolveModel(
      IMPERIO_MODEL_ALIAS_FLASH_LITE,
      false,
      false,
      effectiveHasAccessToPreview,
      config,
      effectiveUseLatestFlash,
      effectiveUseLatestFlashLite,
    );
  }

  return resolveModel(
    requestedModel,
    useImperio3_1,
    useCustomToolModel,
    effectiveHasAccessToPreview,
    config,
    effectiveUseLatestFlash,
    effectiveUseLatestFlashLite,
  );
}

export function getDisplayString(
  model: string,
  config?: ModelCapabilityContext,
) {
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    const definition = config.modelConfigService.getModelDefinition(model);
    if (definition?.displayName) {
      return definition.displayName;
    }
  }

  const useLatestFlash = config?.hasLatestFlashGAAccess?.() ?? false;
  const useLatestFlashLite = config?.hasLatestFlashLiteGAAccess?.() ?? false;

  switch (model) {
    case LEGACY_CCPA_FLASH_MODEL:
    case BASE_IMPERIO_FLASH_MODEL:
      return useLatestFlash
        ? LATEST_IMPERIO_FLASH_MODEL
        : BASE_IMPERIO_FLASH_MODEL;
    case BASE_IMPERIO_FLASH_LITE_MODEL:
      return useLatestFlashLite
        ? LATEST_IMPERIO_FLASH_LITE_MODEL
        : BASE_IMPERIO_FLASH_LITE_MODEL;
    case IMPERIO_MODEL_ALIAS_AUTO:
      return 'Auto';
    case PREVIEW_IMPERIO_MODEL_AUTO:
      return 'Auto (Gemini 3)';
    case DEFAULT_IMPERIO_MODEL_AUTO:
      return 'Auto (Gemini 2.5)';
    case GEMMA_4_31B_IT_MODEL:
      return GEMMA_4_31B_IT_MODEL;
    case GEMMA_4_26B_A4B_IT_MODEL:
      return GEMMA_4_26B_A4B_IT_MODEL;
    case IMPERIO_MODEL_ALIAS_PRO:
      return PREVIEW_IMPERIO_MODEL;
    case IMPERIO_MODEL_ALIAS_FLASH:
      return PREVIEW_IMPERIO_FLASH_MODEL;
    case PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL:
      return PREVIEW_IMPERIO_3_1_MODEL;
    case PREVIEW_IMPERIO_FLASH_LITE_MODEL:
      return PREVIEW_IMPERIO_FLASH_LITE_MODEL;
    default:
      return model;
  }
}

/**
 * Checks if the model is a preview model.
 *
 * @param model The model name to check.
 * @param config Optional config object for dynamic model configuration.
 * @returns True if the model is a preview model.
 */
export function isPreviewModel(
  model: string,
  config?: ModelCapabilityContext,
): boolean {
  if (model === 'none') {
    return false;
  }
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    return (
      config.modelConfigService.getModelDefinition(model)?.isPreview === true
    );
  }

  return (
    model === PREVIEW_IMPERIO_MODEL ||
    model === PREVIEW_IMPERIO_3_1_MODEL ||
    model === PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL ||
    model === PREVIEW_IMPERIO_FLASH_MODEL ||
    model === PREVIEW_IMPERIO_MODEL_AUTO ||
    model === IMPERIO_MODEL_ALIAS_AUTO ||
    model === PREVIEW_IMPERIO_FLASH_LITE_MODEL
  );
}

/**
 * Checks if the model is a Pro model.
 *
 * @param model The model name to check.
 * @param config Optional config object for dynamic model configuration.
 * @returns True if the model is a Pro model.
 */
export function isProModel(
  model: string,
  config?: ModelCapabilityContext,
): boolean {
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    return config.modelConfigService.getModelDefinition(model)?.tier === 'pro';
  }
  return model.toLowerCase().includes('pro');
}

/**
 * Checks if the model is an Imperio 3 (Gemini 3 family) model.
 *
 * @param model The model name to check.
 * @param config Optional config object for dynamic model configuration.
 * @returns True if the model is an Imperio 3 (Gemini 3 family) model.
 */
export function isImperio3Model(
  model: string,
  config?: ModelCapabilityContext,
): boolean {
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    // Legacy behavior resolves the model first.
    const resolved = resolveModel(model, false, false, true, config);
    return (
      config.modelConfigService.getModelDefinition(resolved)?.family ===
      'gemini-3'
    );
  }

  const resolved = resolveModel(model);
  return /^gemini-3(\.|-|$)/.test(resolved);
}

/**
 * Checks if the model is an Imperio 2.x (Gemini 2 family) model.
 *
 * @param model The model name to check.
 * @returns True if the model is an Imperio 2.x (Gemini 2 family) model.
 */
export function isImperio2Model(model: string): boolean {
  // This is legacy behavior, will remove this when gemini 2 models are no
  // longer needed.
  return /^gemini-2(\.|$)/.test(model);
}

/**
 * Checks if the model is a "custom" model (not Gemini branded).
 *
 * @param model The model name to check.
 * @param config Optional config object for dynamic model configuration.
 * @returns True if the model is not a Gemini branded model.
 */
export function isCustomModel(
  model: string,
  config?: ModelCapabilityContext,
): boolean {
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    const resolved = resolveModel(model, false, false, true, config);
    return (
      config.modelConfigService.getModelDefinition(resolved)?.tier ===
        'custom' || !resolved.startsWith('gemini-')
    );
  }
  const resolved = resolveModel(model);
  return !resolved.startsWith('gemini-');
}

/**
 * Checks if the model should be treated as a modern model.
 * This includes Gemini 3 models and any custom models.
 *
 * @param model The model name to check.
 * @returns True if the model supports modern features like thoughts.
 */
export function supportsModernFeatures(model: string): boolean {
  if (isImperio3Model(model)) return true;
  return isCustomModel(model);
}

/**
 * Checks if the model is an auto model.
 *
 * @param model The model name to check.
 * @param config Optional config object for dynamic model configuration.
 * @returns True if the model is an auto model.
 */
export function isAutoModel(
  model: string,
  config?: ModelCapabilityContext,
): boolean {
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    return config.modelConfigService.getModelDefinition(model)?.tier === 'auto';
  }
  return (
    model === IMPERIO_MODEL_ALIAS_AUTO ||
    model === PREVIEW_IMPERIO_MODEL_AUTO ||
    model === DEFAULT_IMPERIO_MODEL_AUTO
  );
}

/**
 * Checks if the model supports multimodal function responses (multimodal data nested within function response).
 * This is supported in Gemini 3.
 *
 * @param model The model name to check.
 * @returns True if the model supports multimodal function responses.
 */
export function supportsMultimodalFunctionResponse(
  model: string,
  config?: ModelCapabilityContext,
): boolean {
  if (config?.getExperimentalDynamicModelConfiguration?.() === true) {
    return (
      config.modelConfigService.getModelDefinition(model)?.features
        ?.multimodalToolUse === true
    );
  }
  return model.startsWith('gemini-3-');
}

/**
 * Checks if the given model is considered active based on the current configuration.
 *
 * @param model The model name to check.
 * @param useImperio3_1 Whether Gemini 3.1 Pro Preview is enabled.
 * @returns True if the model is active.
 */
export function isActiveModel(
  model: string,
  useImperio3_1: boolean = false,
  useCustomToolModel: boolean = false,
  experimentalGemma: boolean = true,
): boolean {
  if (!VALID_IMPERIO_MODELS.has(model) || model === 'none') {
    return false;
  }
  if (model === GEMMA_4_31B_IT_MODEL || model === GEMMA_4_26B_A4B_IT_MODEL) {
    return experimentalGemma;
  }
  if (model === PREVIEW_IMPERIO_FLASH_LITE_MODEL) {
    return false;
  }
  if (useImperio3_1) {
    if (model === PREVIEW_IMPERIO_MODEL) {
      return false;
    }
    if (useCustomToolModel) {
      return model !== PREVIEW_IMPERIO_3_1_MODEL;
    } else {
      return model !== PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL;
    }
  } else {
    return (
      model !== PREVIEW_IMPERIO_3_1_MODEL &&
      model !== PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL
    );
  }
}

export const CCPA_AI_MODEL_MAPPINGS: Record<string, string> = {
  [DEFAULT_IMPERIO_3_5_FLASH_MODEL]: SECONDARY_IMPERIO_3_5_FLASH_MODEL,
};

/**
 * @deprecated Use the DEFAULT_IMPERIO_* names. Live-binding aliases kept
 * for existing package consumers; the FLASH/FLASH_LITE defaults are
 * mutated by the experiment-flag appliers above, so these must stay
 * re-export aliases (a const copy would freeze the initial value).
 */
export {
  DEFAULT_IMPERIO_MODEL as DEFAULT_GEMINI_MODEL,
  DEFAULT_IMPERIO_MODEL_AUTO as DEFAULT_GEMINI_MODEL_AUTO,
  DEFAULT_IMPERIO_FLASH_MODEL as DEFAULT_GEMINI_FLASH_MODEL,
  DEFAULT_IMPERIO_FLASH_LITE_MODEL as DEFAULT_GEMINI_FLASH_LITE_MODEL,
  DEFAULT_IMPERIO_EMBEDDING_MODEL as DEFAULT_GEMINI_EMBEDDING_MODEL,
};

/**
 * @deprecated Use the PREVIEW_IMPERIO_* names. Live-binding aliases kept
 * for existing package consumers; the model IDs themselves are real
 * Gemini model names and are unchanged. PREVIEW_IMPERIO_FLASH_MODEL is
 * mutated by setFlashModels/resetModelsForTesting, so its alias must
 * stay a re-export (a const copy would freeze the initial value).
 */
export {
  PREVIEW_IMPERIO_MODEL as PREVIEW_GEMINI_MODEL,
  PREVIEW_IMPERIO_3_1_MODEL as PREVIEW_GEMINI_3_1_MODEL,
  PREVIEW_IMPERIO_3_1_CUSTOM_TOOLS_MODEL as PREVIEW_GEMINI_3_1_CUSTOM_TOOLS_MODEL,
  PREVIEW_IMPERIO_FLASH_MODEL as PREVIEW_GEMINI_FLASH_MODEL,
  PREVIEW_IMPERIO_FLASH_LITE_MODEL as PREVIEW_GEMINI_FLASH_LITE_MODEL,
  PREVIEW_IMPERIO_MODEL_AUTO as PREVIEW_GEMINI_MODEL_AUTO,
};

/**
 * @deprecated Use the BASE_/LATEST_/DEFAULT_/SECONDARY_IMPERIO_* and
 * VALID_IMPERIO_MODELS names. Aliases kept for existing package
 * consumers; the model IDs themselves are real Gemini model names
 * and are unchanged.
 */
export {
  BASE_IMPERIO_FLASH_MODEL as BASE_GEMINI_FLASH_MODEL,
  LATEST_IMPERIO_FLASH_MODEL as LATEST_GEMINI_FLASH_MODEL,
  BASE_IMPERIO_FLASH_LITE_MODEL as BASE_GEMINI_FLASH_LITE_MODEL,
  LATEST_IMPERIO_FLASH_LITE_MODEL as LATEST_GEMINI_FLASH_LITE_MODEL,
  DEFAULT_IMPERIO_3_5_FLASH_MODEL as DEFAULT_GEMINI_3_5_FLASH_MODEL,
  SECONDARY_IMPERIO_3_5_FLASH_MODEL as SECONDARY_GEMINI_3_5_FLASH_MODEL,
  VALID_IMPERIO_MODELS as VALID_GEMINI_MODELS,
};

/**
 * @deprecated Use the IMPERIO_MODEL_ALIAS_* names. The alias values
 * ('auto', 'pro', 'flash', 'flash-lite') are unchanged.
 */
export {
  IMPERIO_MODEL_ALIAS_AUTO as GEMINI_MODEL_ALIAS_AUTO,
  IMPERIO_MODEL_ALIAS_PRO as GEMINI_MODEL_ALIAS_PRO,
  IMPERIO_MODEL_ALIAS_FLASH as GEMINI_MODEL_ALIAS_FLASH,
  IMPERIO_MODEL_ALIAS_FLASH_LITE as GEMINI_MODEL_ALIAS_FLASH_LITE,
};

/** @deprecated Use isImperio3Model. */
export const isGemini3Model = isImperio3Model;
/** @deprecated Use isImperio2Model. */
export const isGemini2Model = isImperio2Model;
