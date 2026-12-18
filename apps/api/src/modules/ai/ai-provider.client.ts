import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AllowedPatientContext } from './ai.types';

export interface GeneratePatientReplyInput {
  systemPrompt: string;
  userPrompt: string;
  context: AllowedPatientContext;
  question: string;
}

@Injectable()
export class AiProviderClient {
  async generateReply(input: GeneratePatientReplyInput): Promise<string> {
    const provider = (process.env.AI_PROVIDER ?? '').trim().toLowerCase();
    const apiKey = (process.env.AI_API_KEY ?? '').trim();

    if (provider === 'mock') {
      return this.generateMockReply(input.context, input.question);
    }

    if (!provider) {
      throw new ServiceUnavailableException(
        'Provedor de IA não configurado no backend (defina AI_PROVIDER e AI_API_KEY).',
      );
    }

    if (!apiKey) {
      throw new ServiceUnavailableException(
        `Chave AI_API_KEY não configurada para o provedor "${provider}".`,
      );
    }

    if (provider === 'openai') {
      return this.callOpenAi(apiKey, input.systemPrompt, input.userPrompt);
    }

    if (provider === 'gemini') {
      return this.callGemini(apiKey, input.systemPrompt, input.userPrompt);
    }

    throw new ServiceUnavailableException(
      `Provedor de IA "${provider}" não é suportado.`,
    );
  }

  private async callOpenAi(
    apiKey: string,
    systemPrompt: string,
    userPrompt: string,
  ): Promise<string> {
    const model = process.env.AI_MODEL?.trim() || 'gpt-4o-mini';

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new BadGatewayException(
        `Falha ao consultar o provedor OpenAI (HTTP ${response.status}).`,
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      throw new BadGatewayException('Provedor OpenAI retornou resposta vazia.');
    }

    return content;
  }

  private async callGemini(
    apiKey: string,
    systemPrompt: string,
    userPrompt: string,
  ): Promise<string> {
    const model = process.env.AI_MODEL?.trim() || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new BadGatewayException(
        `Falha ao consultar o provedor Gemini (HTTP ${response.status}).`,
      );
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
      throw new BadGatewayException('Provedor Gemini retornou resposta vazia.');
    }

    return content;
  }

  private generateMockReply(
    context: AllowedPatientContext,
    question: string,
  ): string {
    const q = question.toLowerCase();
    const firstName = context.patientName.split(' ')[0] ?? context.patientName;
    const primaryRegion = context.visibleLesions[0]?.bodyRegion ?? 'RIGHT_FOREARM';

    if (/(diagn[oó]stico|doen[cç]a|o que eu tenho|o que [eé] isso)/i.test(q)) {
      return JSON.stringify({
        answer:
          'Doutor(a), eu não sei dizer exatamente o que tenho. Vim justamente para o(a) senhor(a) me avaliar e orientar.',
        reportedSymptoms: [],
      });
    }

    if (/(alergia|al[eé]rgic|rem[eé]dio|medica[cç][aã]o|toma)/i.test(q)) {
      const allergiesText =
        context.allergies.length > 0
          ? `Tenho alergia a ${context.allergies.join(' e ')}.`
          : 'Não tenho alergias conhecidas.';
      const medsText =
        context.medications.length > 0
          ? `Atualmente uso ${context.medications.join(' e ')}.`
          : 'Não faço uso contínuo de medicações.';

      return JSON.stringify({
        answer: `${allergiesText} ${medsText}`,
        reportedSymptoms: [],
      });
    }

    // Usa o roteiro de diálogo específico do cenário quando disponível
    if (context.dialogue && context.dialogue.length > 0) {
      for (const entry of context.dialogue) {
        try {
          const regex = new RegExp(entry.pattern, 'i');
          if (regex.test(q)) {
            return JSON.stringify({
              answer: entry.answer,
              reportedSymptoms: (entry.symptoms ?? []).map((symptom) => ({
                ...symptom,
                status: 'reported' as const,
              })),
            });
          }
        } catch {
          // Ignora padrão inválido
        }
      }

      const firstEntry = context.dialogue[0];
      return JSON.stringify({
        answer: `Olá, doutor(a), sou ${firstName}. ${context.chiefComplaint}`,
        reportedSymptoms: (firstEntry?.symptoms ?? []).map((symptom) => ({
          ...symptom,
          status: 'reported' as const,
        })),
      });
    }

    if (/(coceira|co[cç]a|prurido|dor|d[oó]i|ard[eê]ncia|febre|secre[cç][aã]o)/i.test(q)) {
      return JSON.stringify({
        answer:
          'Sinto uma coceira leve de vez em quando no antebraço direito, mas não tenho dor forte, nem secreção ou febre.',
        reportedSymptoms: [
          {
            id: 'prurido-leve-antebraco-direito',
            label: 'Prurido leve ocasional em antebraço direito',
            bodyRegion: primaryRegion,
            onset: 'Há cerca de 3 semanas',
            intensity: 'Leve e ocasional',
            status: 'reported',
          },
        ],
      });
    }

    if (/(quando|tempo|in[ií]cio|come[cç]ou|sol|jardinagem|hist[oó]ri)/i.test(q)) {
      return JSON.stringify({
        answer:
          'Notei essa placa avermelhada e meio descamativa no antebraço direito há cerca de 3 semanas, depois de pegar bastante sol cuidando do jardim. Fora a pressão alta que controlo com remédio, não tive outras mudanças.',
        reportedSymptoms: [
          {
            id: 'placa-eritematosa-descamativa',
            label: 'Placa avermelhada e descamativa no antebraço direito',
            bodyRegion: primaryRegion,
            onset: 'Há cerca de 3 semanas',
            intensity: 'Progressão gradual',
            status: 'reported',
          },
        ],
      });
    }

    return JSON.stringify({
      answer: `Oi, doutor(a), sou o ${firstName}. ${context.chiefComplaint} Também percebi uma coceira leve às vezes, mas sem febre ou dor intensa.`,
      reportedSymptoms: [
        {
          id: 'lesao-cutanea-antebraco-direito',
          label: 'Lesão cutânea avermelhada e descamativa no antebraço direito',
          bodyRegion: primaryRegion,
          onset: 'Há cerca de 3 semanas',
          intensity: 'Prurido leve ocasional',
          status: 'reported',
        },
      ],
    });
  }
}
