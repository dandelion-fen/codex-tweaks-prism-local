// Manually verified public OpenAI Standard / short-context text-token rates.
// USD per million tokens. No network or provider account access is needed.
export const OFFICIAL_PRICE_DATE = '2026-12-08';
export const OFFICIAL_PRICE_SOURCE = 'https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en';
const rates = (input, cache_read, output) => Object.freeze({ input, cache_read, output });
export const OFFICIAL_PRICES = Object.freeze({
  'gpt-6.2-astra': rates(8, 0.4, 40),
  'gpt-6.2-sol': rates(2, 0.1, 10),
  'gpt-6-astra': rates(10, 1, 50),
  'gpt-6.1-sol': rates(2, 0.1, 10),
  'gpt-5.6-sol': rates(5, 0.5, 30),
  'gpt-5.5': rates(5, 0.5, 30),
});

export function resolveReferencePrice(model, localPrices) {
  if (Object.hasOwn(OFFICIAL_PRICES, model)) return { ...OFFICIAL_PRICES[model], basis: 'official-standard',
    verifiedAt: OFFICIAL_PRICE_DATE, sourceUrl: model === 'gpt-5.6-sol' || model === 'gpt-5.5'
      ? 'https://developers.openai.com/api/docs/models/' + model : OFFICIAL_PRICE_SOURCE };
  const price = localPrices?.version === 1 && localPrices.models && Object.hasOwn(localPrices.models, model)
    ? localPrices.models[model] : null;
  return price && [price.input, price.cache_read, price.output].every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0)
    ? { input: price.input, cache_read: price.cache_read, output: price.output, basis: 'local-reference' } : null;
}
