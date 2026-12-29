/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const PROBE = String.raw`
import json
import platform
import sys

result = {
    "available": True,
    "version": platform.python_version(),
    "executable": sys.executable,
    "torch": {"installed": False},
}
try:
    import torch
    result["torch"] = {
        "installed": True,
        "version": torch.__version__,
        "cudaAvailable": bool(torch.cuda.is_available()),
        "cudaVersion": torch.version.cuda,
        "devices": [
            {
                "name": torch.cuda.get_device_name(index),
                "totalMemoryBytes": int(torch.cuda.get_device_properties(index).total_memory),
            }
            for index in range(torch.cuda.device_count())
        ],
    }
except ImportError:
    result["torch"]["error"] = "PyTorch is not installed in this Python environment."
except Exception as error:
    result["torch"]["error"] = str(error)
print(json.dumps(result))
`;

export interface PythonRuntimeReport {
  available: boolean;
  command?: string;
  executable?: string;
  version?: string;
  torch: {
    installed: boolean;
    version?: string;
    cudaAvailable?: boolean;
    cudaVersion?: string | null;
    devices?: Array<{ name: string; totalMemoryBytes: number }>;
    error?: string;
  };
  problems: string[];
}

/**
 * Inspects the exact Python interpreter configured for local generation.
 * This is diagnostic only: it never installs packages, downloads weights,
 * or changes the user's Python environment.
 */
export async function inspectPythonRuntime(
  options: { command?: string; timeoutMs?: number } = {},
): Promise<PythonRuntimeReport> {
  const candidates = options.command
    ? [options.command]
    : process.platform === 'win32'
      ? ['python', 'py']
      : ['python3', 'python'];
  const problems: string[] = [];

  for (const command of candidates) {
    try {
      const { stdout } = await execFileAsync(
        command,
        ['-c', PROBE],
        {
          timeout: options.timeoutMs ?? 10_000,
          maxBuffer: 1024 * 1024,
          windowsHide: true,
        },
      );
      const parsed: unknown = JSON.parse(stdout.trim());
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('version' in parsed) ||
        !('torch' in parsed)
      ) {
        throw new Error('Python probe returned an invalid response.');
      }
      const result = parsed as {
        version: string;
        executable: string;
        torch: PythonRuntimeReport['torch'];
      };
      if (!result.torch.installed) {
        problems.push(
          result.torch.error ?? 'PyTorch is not installed in this environment.',
        );
      }
      if (result.torch.installed && !result.torch.cudaAvailable) {
        problems.push(
          'PyTorch is installed, but CUDA is unavailable; GPU generation is not ready.',
        );
      }
      return {
        available: true,
        command,
        executable: result.executable,
        version: result.version,
        torch: result.torch,
        problems,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      problems.push(`${command}: ${message}`);
      if (options.command) break;
    }
  }

  return {
    available: false,
    torch: { installed: false },
    problems: [
      'Python runtime was not detected. Configure the interpreter used by the video model.',
      ...problems,
    ],
  };
}
