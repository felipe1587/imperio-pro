import {
  ImperioProEventType,
  type ServerImperioProErrorEvent,
  type ServerImperioProStreamEvent,
} from './event-types.ts';

export class AgentTask {
  async acceptAgentMessage(event: ServerImperioProStreamEvent): Promise<void> {
    switch (event.type) {
      case ImperioProEventType.Content:
        // ... resto do código original ...
        break;
      case ImperioProEventType.ToolCallRequest:
        // ... resto do código original ...
        break;
      case ImperioProEventType.ToolCallResponse:
        // ... resto do código original ...
        break;
      // Este tipo agora vem de ServerImperioProStreamEvent
      case ImperioProEventType.ToolCallConfirmation:
        // ... resto do código original ...
        break;
    }
  }
}
