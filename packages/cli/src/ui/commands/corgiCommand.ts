/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { CommandKind, type SlashCommand } from './types.js';
import { getCommandDescription } from '../../i18n/index.js';

export const corgiCommand: SlashCommand = {
  name: 'corgi',
  description: getCommandDescription('corgi'),
  kind: CommandKind.BUILT_IN,
  action: (context, _args) => {
    context.ui.toggleCorgiMode();
  },
};
