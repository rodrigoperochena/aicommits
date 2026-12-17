// AI prompt logic
import { getApiKey } from './utils/env';
const API_URL = 'https://api.deepseek.com/chat/completions';

export async function getAICommitMessage(diff: string): Promise<string> {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getApiKey()}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        model: 'deepseek-flash',
        thinking: {
          type: 'disabled'
        },
        messages: [
          {
            role: 'system',
            content: `You write concise and clear Git commit messages.
            
            Return only the commit message as plain text.
            Start directly with the commit subject.
            Do not wrap the message in Markdown code fences or quotation marks.
            Do not include introductions, explanations, or commentary.`,
          },
          {
            role: 'user',
            content: `Generate a commit message for the following Git diff:\n\n${diff}`,
          },
        ],
        temperature: 0.5,
      }),
    });

    const data = await response.json();
    // console.log('🧪 DeepSeek response:', JSON.stringify(data, null, 2));

    // UX enhancement: helpful + savage
    if (data.error?.message?.toLowerCase().includes('insufficient balance')) {
      throw new Error(
        '💸 DeepSeek says you’re broke. Top up your AI funds at https://platform.deepseek.com/ before tryna automate like a baller.'
      );
    }

    if (!response.ok) {
      throw new Error(data.error?.message ?? `Deepseek request failed with HTTP  ${response.status}`)
    }

    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Unexpected DeepSeek response:\n' + JSON.stringify(data));
    }

    return data.choices[0].message.content.trim();
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error(
        'DeepSeek did not respond within 30 seconds. Try again later.'
      );
    }

    throw error;
  }
}

export async function explainDiff(diff: string): Promise<string> {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getApiKey()}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        model: 'deepseek-flash',
        thinking: {
          type: 'disabled'
        },
        messages: [
          {
            role: 'system',
            content: 'You are a helpful code assistant that explains Git changes.',
          },
          {
            role: 'user',
            content: `Explain what was changed in this diff:\n\n${diff}`,
          },
        ],
        temperature: 0.5,
      }),
    });

    const data = await response.json();
    // console.log('🧪 DeepSeek response:', JSON.stringify(data, null, 2));

    if (!response.ok) {
      throw new Error(data.error?.message ?? `Deepseek request failed with HTTP ${response.status}`)
    }

    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Unexpected DeepSeek response:\n' + JSON.stringify(data));
    }

    return data.choices[0].message.content.trim();
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new Error(
        'DeepSeek did not respond within 30 seconds. Try again later.'
      );
    }

    throw error;
  }
}