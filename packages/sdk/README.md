# @imperio-pro/imperio-pro-sdk

The Imperio Pro SDK provides a programmatic interface to interact with the
Imperio Pro agent, its model-provider integrations, and available tools.

## Installation

```bash
npm install @imperio-pro/imperio-pro-sdk
```

## Usage

```typescript
import { ImperioProAgent } from '@imperio-pro/imperio-pro-sdk';

async function main() {
  const agent = new ImperioProAgent({
    instructions: 'You are a helpful assistant.',
  });

  const controller = new AbortController();
  const signal = controller.signal;

  // Stream responses from the agent
  const stream = agent.sendStream('Why is the sky blue?', signal);

  for await (const chunk of stream) {
    if (chunk.type === 'content') {
      process.stdout.write(chunk.value.text || '');
    }
  }
}

main().catch(console.error);
```
