/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { DirectoryComponent } from '../components/DirectoryComponent.js';
export async function directoryCommand(context) {
  // ... código anterior da função

  return (
    <DirectoryComponent
      folders={dirsToConfirm}
      onComplete={context.ui.removeComponent}
      trustedDirs={added}
      errors={errors}
      finishAddingDirectories={finishAddingDirectories}
      config={config}
      addItem={addItem}
    />
  );
}
