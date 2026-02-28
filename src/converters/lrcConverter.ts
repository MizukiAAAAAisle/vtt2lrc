import { SubtitleEntry, ConverterOptions } from '../types';
import { msToLrcTime } from '../utils/time';
import { removeHtmlTags, cleanText } from '../utils/text';

/**
 * LRC 转换器
 */
export class LrcConverter {
  private options: Required<ConverterOptions>;
  
  constructor(options: ConverterOptions = {}) {
    this.options = {
      mergeSameTime: options.mergeSameTime ?? false,
      removeHtml: options.removeHtml ?? true,
      trimWhitespace: options.trimWhitespace ?? true
    };
  }
  
  /**
   * 将字幕条目转换为 LRC 格式
   */
  convert(entries: SubtitleEntry[]): string {
    const lines: string[] = [];
    
    // 按开始时间排序
    const sorted = [...entries].sort((a, b) => a.startTime - b.startTime);
    
    // 处理合并相同时间戳
    const processed = this.options.mergeSameTime 
      ? this.mergeSameTimeEntries(sorted)
      : sorted;
    
    for (const entry of processed) {
      const timeTag = msToLrcTime(entry.startTime);
      let text = entry.text;
      
      // 处理文本
      if (this.options.removeHtml) {
        text = removeHtmlTags(text);
      }
      
      text = cleanText(text, this.options.trimWhitespace);
      
      // 将多行文本转换为单行（LRC 标准）
      text = text.replace(/\n/g, ' ');
      
      if (text) {
        lines.push(`${timeTag}${text}`);
      }
    }
    
    return lines.join('\n');
  }
  
  /**
   * 合并相同开始时间戳的条目
   */
  private mergeSameTimeEntries(entries: SubtitleEntry[]): SubtitleEntry[] {
    const groups = new Map<number, SubtitleEntry[]>();
    
    for (const entry of entries) {
      const key = entry.startTime;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(entry);
    }
    
    const result: SubtitleEntry[] = [];
    
    for (const [startTime, group] of groups) {
      if (group.length === 1) {
        result.push(group[0]);
      } else {
        // 合并文本，取最长的结束时间
        const mergedText = group.map(e => e.text).join(' ');
        const maxEndTime = Math.max(...group.map(e => e.endTime));
        
        result.push({
          index: group[0].index,
          startTime,
          endTime: maxEndTime,
          text: mergedText
        });
      }
    }
    
    // 重新排序
    return result.sort((a, b) => a.startTime - b.startTime);
  }
}
