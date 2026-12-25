/**
 * Genkit stub — DEMO MODE.
 * Avoids Vertex AI / GCP initialization warnings when running without credentials.
 *
 * @module lib/ai/genkit
 */

import { genkit } from 'genkit'

export const ai = genkit({
  plugins: [],
})
