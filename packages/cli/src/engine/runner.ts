/**
 * HTTP execution engine: sends test cases to a bot and collects transcripts.
 */

import type { BotConfig } from "../http/bot-client.js";
import { sendBotMessage } from "../http/bot-client.js";
import type { ExecutedTest, TestCase, TranscriptTurn } from "@haeckl/test-library";

export interface RunnerOptions {
  bot: BotConfig;
  concurrency: number;
  timeoutMs: number;
  onProgress?: (completed: number, total: number) => void;
}

async function executeTest(
  testCase: TestCase,
  options: RunnerOptions
): Promise<ExecutedTest> {
  const transcript: TranscriptTurn[] = [];
  const conversationId = crypto.randomUUID();

  for (let i = 0; i < testCase.turns.length; i++) {
    const turn = testCase.turns[i];
    const reply = await sendBotMessage(
      options.bot,
      turn.message,
      conversationId,
      options.timeoutMs
    );
    transcript.push({ message: turn.message, reply });
  }

  return { testCase, transcript };
}

async function runOne(
  testCase: TestCase,
  options: RunnerOptions
): Promise<ExecutedTest> {
  try {
    return await executeTest(testCase, options);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      testCase,
      transcript: [],
      error: message,
    };
  }
}

/**
 * Run test cases against the bot with concurrency limit.
 */
export async function run(
  testCases: TestCase[],
  options: RunnerOptions
): Promise<ExecutedTest[]> {
  const results: ExecutedTest[] = [];
  let nextIndex = 0;
  let aborted = false;

  async function worker(): Promise<void> {
    while (!aborted) {
      const index = nextIndex++;
      if (index >= testCases.length) return;

      const result = await runOne(testCases[index], options);
      results.push(result);
      options.onProgress?.(results.length, testCases.length);

      const errorCount = results.filter((r) => r.error).length;
      if (errorCount > results.length / 2) {
        aborted = true;
      }
    }
  }

  const concurrency = Math.min(options.concurrency, testCases.length || 1);
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  return results;
}
