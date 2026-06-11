/**
 * @license
 * Copyright 2026 Imperio Systems
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { render, Box, Text } from 'ink';
import { AskUserDialog } from '../src/ui/components/AskUserDialog.js';
import { KeypressProvider } from '../src/ui/contexts/KeypressContext.js';
import { QuestionType, type Question } from '@google/gemini-cli-core';

const DEMO_QUESTIONS: Question[] = [
  {
    question: 'Qual tipo de projeto deseja criar?',
    header: 'Tipo de Projeto',
    options: [
      {
        label: 'Aplicação Web',
        description: 'React, Next.js ou equivalente',
      },
      {
        label: 'CLI',
        description: 'Ferramenta de linha de comando',
      },
      {
        label: 'Biblioteca',
        description: 'Pacote compartilhado ou SDK',
      },
    ],
    multiSelect: false,
  },
  {
    question: 'Quais recursos deseja habilitar?',
    header: 'Recursos',
    options: [
      {
        label: 'TypeScript',
        description: 'Tipagem estática',
      },
      {
        label: 'ESLint',
        description: 'Lint e formatação',
      },
      {
        label: 'Testes Unitários',
        description: 'Configuração Vitest',
      },
      {
        label: 'CI/CD',
        description: 'Pipelines automatizados',
      },
    ],
    multiSelect: true,
  },
  {
    question: 'Qual será o nome do projeto?',
    header: 'Nome do Projeto',
    type: QuestionType.TEXT,
    placeholder: 'imperio-project',
  },
  {
    question: 'Inicializar repositório Git?',
    header: 'Git',
    type: QuestionType.YESNO,
  },
];

const Demo = () => {
  const [result, setResult] = useState<null | Record<string, string>>(null);
  const [cancelled, setCancelled] = useState(false);

  if (cancelled) {
    return (
      <Box padding={1}>
        <Text color="red">
          Operação cancelada. Inicialização abortada.
        </Text>
      </Box>
    );
  }

  if (result) {
    return (
      <Box
        flexDirection="column"
        padding={1}
        borderStyle="single"
        borderColor="green"
      >
        <Text bold color="green">
          Configuração concluída com sucesso
        </Text>

        {DEMO_QUESTIONS.map((q, i) => (
          <Box key={i} marginTop={1}>
            <Text color="gray">{q.header}: </Text>
            <Text>{result[i] || '(não informado)'}</Text>
          </Box>
        ))}

        <Box marginTop={1}>
          <Text color="dim">
            Pressione Ctrl+C para encerrar
          </Text>
        </Box>
      </Box>
    );
  }

  return (
    <KeypressProvider>
      <Box padding={1} flexDirection="column">
        <Text bold marginBottom={1}>
          Imperio CLI • Assistente de Inicialização
        </Text>

        <AskUserDialog
          questions={DEMO_QUESTIONS}
          onSubmit={setResult}
          onCancel={() => setCancelled(true)}
        />
      </Box>
    </KeypressProvider>
  );
};

render(<Demo />);
