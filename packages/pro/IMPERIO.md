## React & Ink (CLI UI)

### Componentes

1. Use componentes funcionais com hooks. Não use class components.
2. Mantenha componentes Ink pequenos e com responsabilidade única.
3. Props sempre tipadas com TypeScript. Proibido uso de `any`.

### State & Side Effects

1. Use `useReducer` para transições de estado complexas. Evita race conditions e
   loops de render.
2. Não chame `setState` dentro de callbacks do Ink como `onInput`, `onSubmit`.
   Use `useEffect` ou dispare uma action no reducer.
3. Sempre corrija `react-hooks/exhaustive-deps`. Se o lint acusou dependência
   faltando, adicione no array. Use `useCallback`/`useMemo` para estabilizar
   funções/objetos.
4. Efeitos assíncronos devem tratar cancelamento com `AbortController` ou flag
   `isMounted` para evitar memory leak.

### Keyboard Shortcuts

1. Defina atalhos APENAS em `packages/pro/src/config/keyBindings.ts`.
   Centralizado para evitar conflitos.
2. Padrão de definição:
   ```ts
   export const KEY_BINDINGS = {
     submit: { key: 'return' },
     exit: { key: 'escape', command: true },
     help: { key: '?' },
   } as const;
   ```
