/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { zhCN } from '../locales/zh-CN.js';

// 当前支持的语言
export const SUPPORTED_LOCALES = {
  'zh-CN': 'Chinese (Simplified)',
} as const;

export type SupportedLocale = keyof typeof SUPPORTED_LOCALES;

// 翻译数据类型
export type TranslationData = typeof zhCN;

// 翻译键的类型（用于类型安全）
export type TranslationKey = keyof TranslationData;

// 嵌套键的类型
type NestedKeyOf<ObjectType> = {
  [Key in keyof ObjectType & (string | number)]: ObjectType[Key] extends Record<string, unknown>
    ? `${Key}.${NestedKeyOf<ObjectType[Key]>}`
    : Key;
}[keyof ObjectType & (string | number)];

export type TranslationPath = NestedKeyOf<TranslationData>;

// 当前语言设置（默认中文）
let currentLocale: SupportedLocale = 'zh-CN';

// 翻译数据映射
const translations: Record<SupportedLocale, TranslationData> = {
  'zh-CN': zhCN,
};

/**
 * 设置当前语言
 */
export function setLocale(locale: SupportedLocale): void {
  currentLocale = locale;
}

/**
 * 获取当前语言
 */
export function getCurrentLocale(): SupportedLocale {
  return currentLocale;
}

/**
 * 根据路径获取翻译文本
 * @param path - 翻译路径，如 'commands.help'
 * @param params - 可选的参数对象，用于替换模板中的占位符
 * @returns 翻译后的文本
 */
export function t(path: string, params?: Record<string, string | number>): string {
  const keys = path.split('.');
  let current: unknown = translations[currentLocale];
  
  // 沿着路径遍历翻译对象
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      console.warn(`Translation not found for path: ${path}`);
      return path; // 返回原始路径作为回退
    }
  }
  
  if (typeof current !== 'string') {
    console.warn(`Translation at path ${path} is not a string:`, current);
    return path;
  }
  
  // 如果有参数，替换模板中的占位符
  if (params && typeof current === 'string') {
    return current.replace(/\{(\w+)\}/g, (match, key) => 
      key in params ? String(params[key]) : match
    );
  }
  
  return current;
}

/**
 * 类型安全的翻译函数（编译时检查键）
 * 这个函数提供更好的IDE支持和类型检查
 */
export function tt(path: TranslationPath, params?: Record<string, string | number>): string {
  return t(path, params);
}

/**
 * 获取命令描述翻译
 */
export function getCommandDescription(commandName: string): string {
  return t(`commands.${commandName}`);
}

/**
 * 获取子命令描述翻译
 */
export function getSubCommandDescription(commandName: string, subCommandName: string): string {
  return t(`subcommands.${commandName}.${subCommandName}`);
}

/**
 * 获取错误消息翻译
 */
export function getErrorMessage(errorKey: string, params?: Record<string, string | number>): string {
  return t(`errors.${errorKey}`, params);
}

/**
 * 获取系统消息翻译
 */
export function getSystemMessage(messageKey: string, params?: Record<string, string | number>): string {
  return t(`system.${messageKey}`, params);
}

/**
 * 获取通用词汇翻译
 */
export function getCommonText(textKey: string): string {
  return t(`common.${textKey}`);
}

/**
 * 获取聊天相关消息翻译
 */
export function getChatMessage(messageKey: string, params?: Record<string, string | number>): string {
  return t(`chat.${messageKey}`, params);
}

/**
 * 获取内存相关消息翻译
 */
export function getMemoryMessage(messageKey: string, params?: Record<string, string | number>): string {
  return t(`memory.${messageKey}`, params);
}

/**
 * 获取帮助文本翻译
 */
export function getHelpText(textKey: string): string {
  return t(`help.${textKey}`);
}

/**
 * 获取About页面文本翻译
 */
export function getAboutText(textKey: string): string {
  return t(`about.${textKey}`);
}

/**
 * 获取使用说明翻译
 */
export function getUsageText(usageKey: string): string {
  return t(`usage.${usageKey}`);
}

// 导出默认的翻译函数
export { t as translate };

// 为了向后兼容，导出一些常用的翻译
export const i18n = {
  t,
  tt,
  getCommandDescription,
  getSubCommandDescription,
  getErrorMessage,
  getSystemMessage,
  getCommonText,
  getChatMessage,
  getMemoryMessage,
  getHelpText,
  getAboutText,
  getUsageText,
  setLocale,
  getCurrentLocale,
} as const;