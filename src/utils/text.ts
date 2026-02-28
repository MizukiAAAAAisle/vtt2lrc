/**
 * 文本处理工具
 */

/**
 * 移除 HTML 标签
 */
export function removeHtmlTags(text: string): string {
  return text.replace(/<[^>]+>/g, '');
}

/**
 * 清理文本（合并空白行、修剪两端空白）
 */
export function cleanText(text: string, trimWhitespace: boolean = true): string {
  let cleaned = text;
  
  if (trimWhitespace) {
    cleaned = cleaned.trim();
    // 合并多个空白行
    cleaned = cleaned.replace(/\n\s*\n/g, '\n');
  }
  
  return cleaned;
}
