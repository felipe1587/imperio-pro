# Mapeamento TS -> Rust

| Arquivo TS: packages/core/src/ | Arquivo Rust: rust-crates/imperio-core/src/ | Responsável |
| --- | --- | --- |
| apiKeyCredentialStorage.ts | auth/credential_storage.rs | Storage de API Key |
| baseLlmClient.ts | llm/base_client.rs | Trait base do cliente LLM |
| client.ts | llm/imperio_client.rs | Cliente principal ImperioClient |
| contentGenerator.ts | llm/content_generator.rs | Trait ContentGenerator |
| coreToolHookTriggers.ts | tools/hooks.rs | Hooks de tools |
| coreToolScheduler.ts | tools/scheduler.rs | Agendador de tools |
| fakeContentGenerator.ts | llm/fake_generator.rs | Mock pra testes |
| imperioChat.ts | chat/chat_session.rs | Sessão de chat |
| imperioRequest.ts | llm/request.rs | Structs de Request/Response |
| logger.ts | utils/logger.rs | Logger de sessão |
| loggingContentGenerator.ts | llm/logging_generator.rs | Wrapper com log |
| prompts.ts | prompts/mod.rs | Prompts do sistema |
| recordingContentGenerator.ts | llm/recording_generator.rs | Gravação de calls |
| tokenLimits.ts | config/token_limits.rs | Limites de tokens por modelo |
| turn.ts | chat/turn.rs | Struct Turn de conversa |

## Próximo passo
Rodar `cargo new` nas pastas e migrar 1 por 1 na ordem da tabela
