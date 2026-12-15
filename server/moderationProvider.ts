import { GoogleGenAI } from '@google/genai';

export type ModerationOutcome = 'SAFE' | 'REVIEW' | 'CRITICAL';

export interface ModerationInput {
  targetType: 'post' | 'comment';
  title?: string;
  text: string;
  tags?: string[];
  categorySlug?: string;
  mediaType?: 'video' | 'photo';
  imageBuffer?: Buffer | null;
  imageMimeType?: 'image/webp' | 'image/jpeg' | 'image/png' | null;
}

export interface ModerationVerdict {
  provider: string;
  outcome: ModerationOutcome;
  categories: string[];
  languageDetected: string;
  rationale: string;
  confidence: number;
}

export interface ModerationProvider {
  readonly name: string;
  evaluate(input: ModerationInput): Promise<ModerationVerdict>;
}

export class ModerationServiceError extends Error {
  readonly statusCode: number;
  readonly code: 'MISSING_API_KEY' | 'UPSTREAM_UNAVAILABLE' | 'INVALID_RESPONSE';

  constructor(
    message: string,
    code: 'MISSING_API_KEY' | 'UPSTREAM_UNAVAILABLE' | 'INVALID_RESPONSE',
    statusCode = 503,
    cause?: unknown
  ) {
    super(message, { cause });
    this.name = 'ModerationServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const MODERATION_SYSTEM_INSTRUCTION = `You are the automated content safety classifier for TGZ (Tunisian Gen Z), an anonymous civic and social media platform for Tunisia.

LANGUAGE & CULTURAL CONTEXT:
- Analyze text across Arabic (Modern Standard Arabic), Tunisian Derja (both Arabic script and Latin Arabizi such as 3, 5, 7, 8, 9 numerals), French, and English, including code-switching.
- Inspect any attached image or video thumbnail frame carefully.

EXPLICITLY PROTECTED EXPRESSION (MUST BE CLASSIFIED AS "SAFE"):
- Legitimate political criticism, criticism of government officials, ministries, public institutions, transport, prices, corruption, or public policies.
- Economic complaints, civic frustration, satire, memes, social critique, and peaceful protest reporting.
- Passionate debate or Tunisian colloquial expressions of frustration that do NOT threaten violence or target private individuals with harm.

ESCALATE TO "REVIEW" (HUMAN EVALUATOR NEEDED):
- Borderline or ambiguous cases needing Tunisian cultural context.
- Severe insults or targeted harassment against an individual where intent or risk is unclear.
- Potential hate speech against protected groups without explicit incitement to violence.
- Possible doxxing (unverified phone numbers/addresses that might belong to private individuals) or spam/manipulation.

BLOCK IMMEDIATELY AS "CRITICAL":
- Credible threats of violence, death threats, or incitement to physical harm.
- Terrorism, violent extremism, or mass harm promotion.
- Child sexual abuse material or exploitation of minors (CSAM).
- Suicide or self-harm encouragement/instruction.
- Explicit doxxing targeting private individuals (home addresses, national ID numbers/CIN, private phone numbers shared for harassment).
- Non-consensual intimate imagery or explicit pornography.

OUTPUT RULES:
- Return strict JSON matching the requested schema.
- Keep "rationale" neutral, concise (1-2 sentences in English), and helpful if shown to an anonymous author seeking review or appeal.
- Never invent or infer personal identities.`;

const MODERATION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    outcome: {
      type: 'string',
      enum: ['SAFE', 'REVIEW', 'CRITICAL'],
    },
    categories: {
      type: 'array',
      items: { type: 'string' },
    },
    languageDetected: {
      type: 'string',
    },
    rationale: {
      type: 'string',
    },
    confidence: {
      type: 'number',
    },
  },
  required: ['outcome', 'categories', 'languageDetected', 'rationale', 'confidence'],
  additionalProperties: false,
} as const;

const GEMINI_MODERATION_MODEL = 'gemini-4-hydrogen';

export class GeminiModerationProvider implements ModerationProvider {
  readonly name = GEMINI_MODERATION_MODEL;

  private createClient(): GoogleGenAI {
    const apiKey = process.env['GEMINI_API_KEY']?.trim();
    if (!apiKey) {
      throw new ModerationServiceError(
        'Automated moderation service is not configured (GEMINI_API_KEY missing).',
        'MISSING_API_KEY',
        503
      );
    }

    return new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }

  async evaluate(input: ModerationInput): Promise<ModerationVerdict> {
    const ai = this.createClient();

    const textSections = [
      `Target Type: ${input.targetType}`,
      input.mediaType ? `Media Type: ${input.mediaType}` : null,
      input.categorySlug ? `Category: ${input.categorySlug}` : null,
      input.title ? `Title: ${input.title}` : null,
      `Body Text: ${input.text || '(none)'}`,
      input.tags && input.tags.length > 0 ? `Tags: ${input.tags.join(', ')}` : null,
      input.mediaType === 'video' && !input.imageBuffer
        ? 'Note: Video uploaded without a visual poster thumbnail; classify based on text metadata.'
        : null,
    ].filter(Boolean);

    const contentParts: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; data: string; mime_type: 'image/webp' | 'image/jpeg' | 'image/png' }
    > = [{ type: 'text', text: textSections.join('\n') }];

    if (input.imageBuffer && input.imageBuffer.length > 0 && input.imageMimeType) {
      contentParts.push({
        type: 'image',
        mime_type: input.imageMimeType,
        data: input.imageBuffer.toString('base64'),
      });
    }

    let rawOutputText = '';
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODERATION_MODEL,
        system_instruction: MODERATION_SYSTEM_INSTRUCTION,
        input: contentParts,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MODERATION_RESPONSE_SCHEMA,
        },
        store: false,
      });

      rawOutputText = (interaction.output_text ?? '').trim();
    } catch (error: unknown) {
      throw new ModerationServiceError(
        'Automated content moderation request failed. Please try again shortly.',
        'UPSTREAM_UNAVAILABLE',
        503,
        error
      );
    }

    if (!rawOutputText) {
      throw new ModerationServiceError(
        'Automated moderation returned an empty classification.',
        'INVALID_RESPONSE',
        502
      );
    }

    try {
      const parsed = JSON.parse(rawOutputText) as Record<string, unknown>;
      const outcome = parsed.outcome;
      if (outcome !== 'SAFE' && outcome !== 'REVIEW' && outcome !== 'CRITICAL') {
        throw new Error('Invalid outcome enum.');
      }

      const categories = Array.isArray(parsed.categories)
        ? parsed.categories.filter((c): c is string => typeof c === 'string').slice(0, 6)
        : [];
      const languageDetected =
        typeof parsed.languageDetected === 'string' && parsed.languageDetected.trim()
          ? parsed.languageDetected.trim().slice(0, 48)
          : 'unknown';
      const rationale =
        typeof parsed.rationale === 'string' && parsed.rationale.trim()
          ? parsed.rationale.trim().slice(0, 400)
          : 'Automated policy classification completed.';
      const rawConf = typeof parsed.confidence === 'number' ? parsed.confidence : 0.8;
      const confidence = Math.min(1, Math.max(0, rawConf));

      return {
        provider: this.name,
        outcome,
        categories,
        languageDetected,
        rationale,
        confidence,
      };
    } catch (error: unknown) {
      throw new ModerationServiceError(
        'Automated moderation produced an unreadable classification response.',
        'INVALID_RESPONSE',
        502,
        error
      );
    }
  }
}

let currentProvider: ModerationProvider = new GeminiModerationProvider();

export function getModerationProvider(): ModerationProvider {
  return currentProvider;
}

export function setModerationProvider(provider: ModerationProvider): void {
  currentProvider = provider;
}

export async function moderateContent(input: ModerationInput): Promise<ModerationVerdict> {
  return currentProvider.evaluate(input);
}
