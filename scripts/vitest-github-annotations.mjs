/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

// Emits one GitHub Actions error annotation per failed test so CI failures
// are diagnosable from the public check annotations, without needing admin
// access to the full job log. No-op outside GitHub Actions.
export default class GithubAnnotationsReporter {
  onTestCaseResult(testCase) {
    if (process.env.GITHUB_ACTIONS !== 'true') {
      return;
    }
    const result = testCase.result();
    if (result.state !== 'failed') {
      return;
    }
    const escape = (value) =>
      String(value)
        .replaceAll('%', '%25')
        .replaceAll('\r', '%0D')
        .replaceAll('\n', '%0A');
    const firstError = result.errors?.[0];
    const message = firstError?.message ?? 'Test failed';
    const file = testCase.module?.moduleId ?? '';
    console.log(
      `::error title=${escape(testCase.fullName)}::${escape(file)} ${escape(message).slice(0, 500)}`,
    );
  }
}
