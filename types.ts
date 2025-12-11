export interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  speaker: string;
  isDeleted: boolean; // If true, this part of video is skipped
}

export enum AppState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PROCESSING = 'PROCESSING',
  EDITING = 'EDITING',
  SUMMARY = 'SUMMARY',
}

export interface SummaryResult {
  summary: string;
  actionItems: string[];
}

export interface SafetyIssue {
  segmentId: string;
  type: 'PII' | 'HATE_SPEECH' | 'HARASSMENT' | 'DANGEROUS_CONTENT' | 'OTHER';
  description: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface SafetyEvaluationResult {
  issues: SafetyIssue[];
}
