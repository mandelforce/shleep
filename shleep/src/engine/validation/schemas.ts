import { z } from 'zod';
import { PHASES } from '../types';

// Shapes of content files. Conditions and effects are checked separately (validateContent)
// so their messages can name the exact unsupported type and the broken reference.
const id = z.string().regex(/^[a-z0-9_]+$/, 'ids use lowercase letters, digits and _');
const phase = z.enum(PHASES as [string, ...string[]]);
const scalar = z.union([z.string(), z.number(), z.boolean()]);
const anyList = z.array(z.unknown());
const meta = z.object({ status: z.enum(['draft', 'review', 'final']).optional(), notes: z.string().optional(), tags: z.array(z.string()).optional() }).optional();
const knotRef = z.string().regex(/^[a-z0-9_]+#[A-Za-z0-9_.]+$/, 'knot references look like "file#knot"');

export const CharacterSchema = z.object({
  id,
  name: z.string().min(1),
  asset: z.string().min(1),
  look: z.record(z.string(), scalar).optional(),
  personality: z.string(),
  traits: z.array(z.string()),
  initialGoals: z.array(z.string()),
  initialConcerns: z.array(z.string()),
  initialKnowledge: z.record(z.string(), scalar).optional(),
  inkFile: z.string().min(1),
  inkBindings: z.record(z.string(), z.string()).optional(),
  conversations: z.array(z.object({ knot: knotRef, conditions: anyList.optional(), priority: z.number().optional() })),
  dreamAssociations: z.array(z.string()),
  defaultLocation: z.string().nullable(),
  meta,
});

export const EventSchema = z.object({
  id,
  type: z.enum(['mandatory_story', 'conditional_story', 'conversation', 'village_event', 'ambient', 'activity', 'dream', 'morning', 'octopus_intervention']),
  description: z.string().min(1),
  triggers: z.array(z.enum(['phaseEnter', 'countBeat', 'refusal', 'conversationEnd', 'arrive', 'talk', 'idle'])).min(1),
  dayMin: z.number().int().optional(),
  dayMax: z.number().int().optional(),
  phases: z.array(phase).optional(),
  conditions: anyList,
  priority: z.number(),
  weight: z.number().positive().optional(),
  essential: z.boolean().optional(),
  location: z.string().optional(),
  characters: z.array(z.string()).optional(),
  content: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('ink'), knot: knotRef }),
    z.object({ kind: z.literal('command'), command: z.object({ type: z.string() }).loose() }),
    z.object({ kind: z.literal('none') }),
  ]),
  effectsOnStart: anyList.optional(),
  effects: anyList,
  once: z.boolean().optional(),
  leavable: z.boolean().optional(),
  repeat: z.object({ max: z.number().int().positive().optional(), cooldownSeqs: z.number().int().positive().optional() }).optional(),
  meta,
});

export const FlagSchema = z.object({ key: id, description: z.string(), initial: scalar.optional() });

export const LocationSchema = z.object({ id, name: z.string(), asset: z.string(), unlockedByDefault: z.boolean(), adjacent: z.array(z.string()), anytime: z.boolean().optional() });
export const ObjectSchema = z.object({ id, name: z.string(), asset: z.string(), kind: z.enum(['item', 'building', 'material']), dreamIngredient: z.string().optional() });

export const CountingNightSchema = z.object({
  id,
  dayMin: z.number().int(),
  dayMax: z.number().int().optional(),
  target: z.number().int().positive(),
  line: z.array(z.string()).min(1),
  conditions: anyList.optional(),
  priority: z.number().optional(),
});

export const PhaseGraphSchema = z.object({
  initial: phase,
  initialDay: z.number().int(),
  initialSkin: z.string().optional(),
  freeMovement: z.array(phase),
  transitions: z.array(
    z.object({
      from: phase,
      to: phase,
      on: z.enum(['auto', 'goToSleep', 'countingComplete', 'dreamComplete', 'morningDone']),
      conditions: anyList,
      blockedMessage: z.string().optional(),
      effects: anyList.optional(),
      advancesDay: z.boolean().optional(),
    }),
  ),
});
