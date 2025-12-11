
# ScriptSync - AI Video Editor & Meeting Assistant

ScriptSync is a smart video transcription and editing tool built with React and the Google Gemini API. It revolutionizes how users interact with video content by allowing them to **edit video by editing text**. It is designed for recording meetings, generating accurate transcripts with speaker detection, and providing intelligent summaries and safety analysis.

## 🚀 Key Features

### 1. Video Capture & Input
- **Browser-based Recording**: Capture high-quality video and audio directly within the browser using the MediaRecorder API.
- **File Upload**: Support for uploading existing video files for processing.
- **Sample Mode**: Includes a built-in sample video (Sintel Trailer) to demonstrate speaker diarization capabilities.

### 2. AI Transcription & Diarization
- **Powered by Gemini 2.5 Flash**: Utilizes Google's multimodal model to process video/audio directly.
- **Speaker Identification**: Automatically distinguishes between different speakers (Speaker 1, Speaker 2, etc.).
- **JSON Structured Output**: Ensures precise timestamps and text mapping for synchronization.

### 3. Text-Based Editing (Non-Destructive)
- **Edit by Deleting**: Removing text from the transcript automatically marks that segment of the video to be skipped during playback.
- **Visual Feedback**: Deleted segments appear grayed out and strikethrough in the transcript.
- **Playback Logic**: The custom video player logic automatically jumps over "deleted" segments in real-time.

### 4. Meeting Intelligence
- **AI Summary**: Generates a concise executive summary of the content.
- **Action Items**: Automatically extracts key tasks and to-dos from the conversation.

### 5. Safety & PII Detection
- **Safety Check**: Scans the transcript for Personally Identifiable Information (PII) like names, emails, and phone numbers.
- **Content Moderation**: Identifies potential safety issues such as hate speech or harassment.
- **Visual Highlighting**: Flagged segments are highlighted in red with tooltips explaining the issue.

---

## 🛠️ Technical Stack

- **Frontend Framework**: React 19
- **Styling**: Tailwind CSS (Utility-first styling)
- **Icons**: Lucide React
- **AI SDK**: `@google/genai` (Official Google GenAI SDK for JavaScript)
- **Build Tooling**: ES Modules (native browser support via importmap)

---

## 🤖 AI Implementation Details

ScriptSync leverages the **Gemini 2.5 Flash** model for three distinct tasks, optimizing for speed and multimodal capabilities.

### 1. Transcription Service (`transcribeVideo`)
- **Input**: Raw Video Blob (converted to Base64).
- **Prompt**: System instructions for verbatim transcription and speaker labeling.
- **Config**: Uses `responseSchema` to force a strict JSON array output containing `start`, `end`, `text`, and `speaker`.

### 2. Summarization Service (`generateMeetingSummary`)
- **Input**: Concatenated text of non-deleted transcript segments.
- **Prompt**: Requests an executive summary and a list of action items.
- **Config**: Returns a JSON object with `summary` (string) and `actionItems` (array).

### 3. Safety Evaluation (`evaluateTranscriptSafety`)
- **Input**: Transcript text segments.
- **Prompt**: Analyzes text for PII and safety policy violations.
- **Config**: Returns a structured list of issues mapped to segment IDs.

---

## 📦 Data Structure

**Transcript Segment:**
```typescript
interface TranscriptSegment {
  id: string;
  start: number; // Seconds
  end: number;   // Seconds
  text: string;
  speaker: string;
  isDeleted: boolean; // Controls video playback skipping
}
```

---

## 🏃‍♂️ Setup & Requirements

1. **API Key**: The application requires a valid Google Gemini API Key.
   - The key must be available in `process.env.API_KEY`.
2. **Permissions**:
   - Camera & Microphone access is required for the recording feature.

## 📝 Usage

1. **Start**: Click "Start Recording" to capture a meeting or "Try Sample" to test.
2. **Transcribe**: Wait for Gemini to process the video.
3. **Edit**: 
   - Click text to jump to that point in the video.
   - Click the **Trash Icon** next to a paragraph to "delete" that part of the video.
   - Click the **Speaker Name** to rename speakers globally.
4. **Analyze**: Use the "Safety Check" or "AI Summary" buttons in the header.
