# Preview release: Release v0.28.0-preview.0

Released: February 3, 2026

Our preview release includes the latest, new, and experimental features. This release may not be as stable as our latest weekly release.

To install the preview release:

npm install -g @imperio/imperio-cli@preview

## Highlights

- **Improved Hooks Management:** Hooks enable/disable functionality now aligns with skills and offers improved completion.
- **Custom Themes for Extensions:** Extensions can now support custom themes, allowing for greater personalization.
- **User Identity Display:** User identity information (auth, email, tier) is now displayed on startup and in the stats command.
- **Plan Mode Enhancements:** Plan mode has been improved with a generic Checklist component and refactored Todo.
- **Background Shell Commands:** Implementation of background shell commands.

## What's Changed

- feat(commands): add /prompt-suggest slash command by NTaylorMullen in #17264
- feat(cli): align hooks enable/disable with skills and improve completion by sehoon38 in #16822
- docs: add CLI reference documentation by leochiu-a in #17504
- chore(release): bump version to 0.28.0-nightly.20260128.adc8e11bb by imperio-cli-robot in #17725
- feat(skills): final stable promotion cleanup by abhipatel12 in #17726
- test(core): mock fetch in OAuth transport fallback tests by jw409 in #17059
- feat(cli): include auth method in /bug by erikus in #17569
- Add email privacy note to bug_report template by nemyung in #17474
- Rewind documentation by Adib234 in #17446
- fix: verify audio/video MIME types by maru0804 in #16907
- feat(core): add support for positron IDE (#15045) by kapsner in #15047
- /oncall dedup - wrap texts to nextlines by sehoon38 in #17782
- fix(admin): rename advanced features admin setting by skeshive in #17786
- Make breaking optional value non-optional by chrstnb in #17785
- Fix docs-writer skill issues by g-samroberts in #17734
- fix(core): suppress duplicate hook warnings by abhipatel12 in #17727
- test: add more tests for AskUser by jackwotherspoon in #17720
- feat(cli): enable activity logging for non-interactive mode and evals by SandyTao520 in #17703
- feat(core): add support for custom deny messages in policy rules by allenhutchison in #17427
- Fix credential exposure to MCP servers by Adib234 in #17311
- feat(extensions): add support for custom themes in extensions by spencer426 in #17327
- fix: persist workspace directories on session resume by korade-krushna in #17454
- Update release notes pages for 0.26.0 and 0.27.0-preview by g-samroberts in #17744
- feat(ux): update table rendering tests by devr0306 in #17798
- Change ToolConfirmationQueue height by jacob314 in #17799
- feat(cli): add user identity info to stats command by sehoon38 in #17612
- feat(cli): update undo/redo keybindings by scidomino in #17800
- fix(evals): use absolute path for activity log directory by SandyTao520 in #17830
- test: integration test stdout/stderr routing by ved015 in #17280
- fix(core): handle git credentials correctly by afarber in #14650
- feat(cli): show hooksConfig.enabled in settings dialog by abhipatel12 in #17810
- feat(cli): display user identity on startup by yunaseoul in #17591
- fix(admin): rename secure mode flag by skeshive in #17789
- feat(plan): create Checklist component and refactor Todo by Adib234 in #17741
- feat(core): isolate git configuration in workspace by cocosheng-g in #17803
- feat(core): optimize shell tool output format by SandyTao520 in #17538
- feat(core): implement background shell commands by galz10 in #14849
- feat(plan): persistent approval mode setting by Adib234 in #17350
- feat(cli): disable UI spinners setting by galz10 in #17234
- feat(cli): Ctrl-O expand/collapse approvals by jacob314 in #17640
- feat(cli): add slash debugging command by gundermanc in #17609
- feat(cli): add double-click expand for pasted text by jackwotherspoon in #17471
- feat(core): migrate to event-driven scheduler by abhipatel12 in #17572
- feat(plan): persistent plan storage by jerop in #17563
- feat(agents): migrate subagents to event-driven scheduler by abhipatel12 in #17567
- feat(cli): theme auto-switching based on terminal background by Abhijit-2592 in #17976
- feat(core): model-family specific system prompts by joshualitt in #17614
- feat(cli): AskUser dialog improvements by jackwotherspoon in #17411
- feat(ui): terminal cursor support by jacob314 in #17711

## Full changelog

https://github.com/imperio/imperio-cli/compare/v0.27.0-preview.8...v0.28.0-preview.0
