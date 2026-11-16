import type { LanguageLayer } from '@/lib/language-breakdown'

/** CSS classes of the core sample layers (see index.css), in rank order. */
const LAYER_CLASSES = ['stratum-1', 'stratum-2', 'stratum-3', 'stratum-4', 'stratum-5'] as const

/** "Other" always takes the neutral texture so it never looks like a real language. */
export function layerClass(layer: LanguageLayer, index: number): string {
  return layer.isOther ? 'stratum-other' : LAYER_CLASSES[index % LAYER_CLASSES.length]
}

/** Maps each named language to its layer class, so a repository row matches its layer. */
export function layerClassByLanguage(layers: LanguageLayer[]): Map<string, string> {
  const map = new Map<string, string>()
  layers.forEach((layer, index) => {
    if (!layer.isOther) map.set(layer.language, layerClass(layer, index))
  })
  return map
}
