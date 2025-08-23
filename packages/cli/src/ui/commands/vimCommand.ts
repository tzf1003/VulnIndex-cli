/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { CommandKind, SlashCommand } from './types.js';
import { getCommandDescription } from '../../i18n/index.js';

export const vimCommand: SlashCommand = {
  name: 'vim',
  description: getCommandDescription('vim'),
  kind: CommandKind.BUILT_IN,
  action: async (context, _args) => {
    const newVimState = await context.ui.toggleVimEnabled();

    const message = newVimState
      ? '进入Vim模式。再次运行/vim即可退出。'
      : '退出Vim模式。';
    return {
      type: 'message',
      messageType: 'info',
      content: message,
    };
  },
};
