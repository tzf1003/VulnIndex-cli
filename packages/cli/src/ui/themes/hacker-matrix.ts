/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { type ColorsTheme, Theme } from './theme.js';

const hackerMatrixColors: ColorsTheme = {
  type: 'dark',
  Background: '#0a0a0a',  // 深黑背景，类似Matrix终端
  Foreground: '#00ff41',  // 经典Matrix绿色
  LightBlue: '#00e5ff',   // 明亮蓝绿色，电子感
  AccentBlue: '#00d4aa',  // 青蓝色高亮
  AccentPurple: '#a855f7', // 紫色高亮，赛博朋克风格
  AccentCyan: '#00fff0',  // 明亮青色，网络风格
  AccentGreen: '#39ff14', // 亮绿色，黑客经典色
  AccentYellow: '#ffff00', // 明黄色，警告色调
  AccentRed: '#ff0040',   // 鲜红色，危险/错误色调
  DiffAdded: '#0f2f1a',   // 深绿背景用于添加的代码
  DiffRemoved: '#2f0f0f', // 深红背景用于删除的代码
  Comment: '#4d7c4d',     // 暗绿色注释
  Gray: '#666666',        // 暗灰色辅助信息
  GradientColors: ['#00ff41', '#00e5ff', '#a855f7'], // Matrix风格渐变
};

const hackerSemanticColors = {
  text: {
    primary: hackerMatrixColors.Foreground,    // #00ff41 Matrix绿
    secondary: hackerMatrixColors.Gray,        // #666666 
    link: hackerMatrixColors.AccentCyan,       // #00fff0 明亮青色链接
    accent: hackerMatrixColors.AccentPurple,   // #a855f7 紫色强调
  },
  background: {
    primary: hackerMatrixColors.Background,    // #0a0a0a 深黑
    diff: {
      added: hackerMatrixColors.DiffAdded,     // #0f2f1a
      removed: hackerMatrixColors.DiffRemoved, // #2f0f0f
    },
  },
  border: {
    default: '#1a1a1a',                        // 稍亮的黑色边框
    focused: hackerMatrixColors.AccentGreen,   // #39ff14 焦点绿色
  },
  ui: {
    comment: hackerMatrixColors.Comment,       // #4d7c4d
    symbol: '#888888',                         // 符号颜色
    gradient: hackerMatrixColors.GradientColors,
  },
  status: {
    error: hackerMatrixColors.AccentRed,       // #ff0040
    success: hackerMatrixColors.AccentGreen,   // #39ff14  
    warning: hackerMatrixColors.AccentYellow,  // #ffff00
  },
};

export const HackerMatrix: Theme = new Theme(
  'Hacker Matrix',
  'dark',
  {
    hljs: {
      display: 'block',
      overflowX: 'auto',
      padding: '0.5em',
      background: hackerMatrixColors.Background,
      color: hackerMatrixColors.Foreground,
    },
    'hljs-keyword': {
      color: hackerMatrixColors.AccentBlue,    // #00d4aa 关键字青蓝色
      fontWeight: 'bold',
    },
    'hljs-selector-tag': {
      color: hackerMatrixColors.AccentBlue,
      fontWeight: 'bold',
    },
    'hljs-literal': {
      color: hackerMatrixColors.AccentPurple,  // #a855f7 字面量紫色
      fontWeight: 'bold',
    },
    'hljs-section': {
      color: hackerMatrixColors.AccentGreen,   // #39ff14 章节绿色
      fontWeight: 'bold',
    },
    'hljs-link': {
      color: hackerMatrixColors.AccentCyan,    // #00fff0 链接青色
    },
    'hljs-function .hljs-keyword': {
      color: hackerMatrixColors.AccentPurple,
    },
    'hljs-subst': {
      color: hackerMatrixColors.Foreground,
    },
    'hljs-string': {
      color: hackerMatrixColors.AccentYellow,  // #ffff00 字符串黄色
    },
    'hljs-title': {
      color: hackerMatrixColors.AccentGreen,   // #39ff14 标题绿色
      fontWeight: 'bold',
    },
    'hljs-name': {
      color: hackerMatrixColors.AccentGreen,
      fontWeight: 'bold',
    },
    'hljs-type': {
      color: hackerMatrixColors.AccentCyan,    // #00fff0 类型青色
      fontWeight: 'bold',
    },
    'hljs-attribute': {
      color: hackerMatrixColors.LightBlue,     // #00e5ff 属性浅蓝
    },
    'hljs-symbol': {
      color: hackerMatrixColors.AccentPurple,
    },
    'hljs-bullet': {
      color: hackerMatrixColors.AccentYellow,
    },
    'hljs-addition': {
      color: hackerMatrixColors.AccentGreen,
      background: hackerMatrixColors.DiffAdded,
    },
    'hljs-variable': {
      color: hackerMatrixColors.LightBlue,     // #00e5ff 变量浅蓝
    },
    'hljs-template-tag': {
      color: hackerMatrixColors.AccentRed,     // #ff0040 模板标签红色
    },
    'hljs-template-variable': {
      color: hackerMatrixColors.AccentRed,
    },
    'hljs-comment': {
      color: hackerMatrixColors.Comment,       // #4d7c4d 注释暗绿
      fontStyle: 'italic',
    },
    'hljs-quote': {
      color: hackerMatrixColors.Comment,
      fontStyle: 'italic',
    },
    'hljs-deletion': {
      color: hackerMatrixColors.AccentRed,
      background: hackerMatrixColors.DiffRemoved,
    },
    'hljs-meta': {
      color: hackerMatrixColors.Gray,          // #666666 元信息灰色
    },
    'hljs-meta-keyword': {
      color: hackerMatrixColors.AccentBlue,
    },
    'hljs-meta-string': {
      color: hackerMatrixColors.AccentYellow,
    },
    'hljs-doctag': {
      color: hackerMatrixColors.AccentPurple,
      fontWeight: 'bold',
    },
    'hljs-strong': {
      fontWeight: 'bold',
      color: hackerMatrixColors.AccentGreen,
    },
    'hljs-emphasis': {
      fontStyle: 'italic',
      color: hackerMatrixColors.AccentCyan,
    },
    'hljs-number': {
      color: hackerMatrixColors.AccentPurple,  // #a855f7 数字紫色
    },
    'hljs-regexp': {
      color: hackerMatrixColors.AccentRed,     // #ff0040 正则表达式红色
    },
    'hljs-tag': {
      color: hackerMatrixColors.AccentBlue,
    },
    'hljs-attr': {
      color: hackerMatrixColors.LightBlue,
    },
    'hljs-built_in': {
      color: hackerMatrixColors.AccentCyan,    // #00fff0 内置函数青色
    },
    'hljs-builtin-name': {
      color: hackerMatrixColors.AccentCyan,
    },
    'hljs-class': {
      color: hackerMatrixColors.AccentGreen,   // #39ff14 类名绿色
    },
    'hljs-selector-id': {
      color: hackerMatrixColors.AccentYellow,
    },
    'hljs-selector-class': {
      color: hackerMatrixColors.AccentGreen,
    },
    'hljs-selector-attr': {
      color: hackerMatrixColors.LightBlue,
    },
    'hljs-selector-pseudo': {
      color: hackerMatrixColors.AccentPurple,
    },
  },
  hackerMatrixColors,
  hackerSemanticColors,
);