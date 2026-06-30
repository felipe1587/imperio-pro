import { ImperioProEventType } from './event-types.ts';

export class Executor {
  run(event: any) {
    if (event.type === ImperioProEventType.ToolCallRequest) {
      // ... resto do código original ...
    }
  }
}
