import type { AssetId, CharacterId, EventId, Phase, Scalar } from './ids';
import type { SelectionExplanation } from './state';

export type PlayerAction =
  | { type: 'start' }
  | { type: 'countSheep' }
  | { type: 'continueDialogue' }
  | { type: 'chooseDialogueOption'; index: number }
  | { type: 'choiceTimedOut' }
  /** Walk away from a running conversation; only events marked `leavable` allow it. */
  | { type: 'leaveConversation' }
  | { type: 'goToSleep' }
  | { type: 'dreamComplete'; correlationId: string }
  | { type: 'goTo'; location: string }
  | { type: 'talkTo'; character: CharacterId };

export type ActionType = PlayerAction['type'];

export type Speaker = CharacterId | 'narrator' | 'datenkrake' | 'app';

export type PresentationCommand =
  | { type: 'setPhase'; phase: Phase; day: number }
  | { type: 'setSkin'; skin: string }
  | { type: 'glitchUi'; intensity: number }
  | { type: 'startCountingSequence'; correlationId: string; target: number; counted: number; line: { id: string; asset: AssetId }[] }
  | { type: 'sheepJumped'; sheep: string; counted: number; target: number }
  | { type: 'sheepRefused'; sheep: string; strike: boolean }
  | { type: 'sheepRemoved'; sheep: string; by: string }
  | { type: 'countingComplete'; correlationId: string }
  | { type: 'startConversation'; knot: string; correlationId: string }
  | { type: 'showDialogueLine'; speaker: Speaker; text: string; tags: string[]; addressPlayer: boolean }
  | { type: 'showChoices'; choices: { index: number; text: string; tags?: string[] }[]; timeoutSeconds?: number; defaultIndex?: number }
  | { type: 'endConversation'; correlationId: string }
  | { type: 'setCharacterAnimation'; character: CharacterId; animation: string }
  | { type: 'changeVillageEnvironment'; changes: Record<string, Scalar> }
  | { type: 'showNarrativeEvent'; event: EventId; description: string }
  | { type: 'playEffect'; effect: string; target?: string }
  | { type: 'enterDream'; correlationId: string; placeholder: true; text: string }
  | { type: 'updateRelationship'; character: CharacterId; value: number; delta: number }
  | { type: 'actionRejected'; action: string; reason: string }
  | { type: 'toast'; text: string };

/** Internal engine bus. Subsystems react to these; the presentation never sees them. */
export type DomainEvent =
  | { type: 'phaseChanged'; from: Phase; to: Phase }
  | { type: 'eventTriggered'; event: EventId; explanation: SelectionExplanation }
  | { type: 'conversationEnded'; knot: string }
  | { type: 'sheepCounted'; sheep: string; counted: number }
  | { type: 'sheepRefused'; sheep: string };
