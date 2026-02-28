import { SubtitleEntry, Parser } from '../types';
import { timeToMs } from '../utils/time';

/**
 * VTT 解析器
 */
export class VttParser implements Parser {
  parse(content: string): SubtitleEntry[] {
    const entries: SubtitleEntry[] = [];
    
    // 移除 BOM 字符
    let normalized = content.replace(/^\uFEFF/, '');
    
    // 检查是否以 WEBVTT 开头
    if (!normalized.trim().startsWith('WEBVTT')) {
      throw new Error('Invalid VTT file: must start with WEBVTT');
    }
    
    // 移除 WEBVTT 头部
    normalized = normalized.replace(/^WEBVTT[^\n]*/, '');
    
    // 按空行分割条目
    const blocks = normalized.split(/\n\s*\n/);
    
    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed) continue;
      
      const entry = this.parseBlock(trimmed);
      if (entry) {
        entries.push(entry);
      }
    }
    
    return entries;
  }
  
  private parseBlock(block: string): SubtitleEntry | null {
    const lines = block.split('\n');
    if (lines.length < 1) return null;
    
    // 第一行可能是序号，也可能是时间行
    let timeLineIndex = 0;
    let index = 0;
    
    // 检查第一行是否是序号（纯数字）
    const firstLine = lines[0].trim();
    if (/^\d+$/.test(firstLine)) {
      index = parseInt(firstLine, 10);
      timeLineIndex = 1;
    }
    
    // 解析时间行
    if (timeLineIndex >= lines.length) return null;
    
    const timeMatch = lines[timeLineIndex].match(
      /^(\d{2}:\d{2}:\d{2}[.,]\d{3}|\d{2}:\d{2}[.,]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[.,]\d{3}|\d{2}:\d{2}[.,]\d{3})/
    );
    
    if (!timeMatch) return null;
    
    const startTime = timeToMs(timeMatch[1]);
    const endTime = timeToMs(timeMatch[2]);
    
    // 剩余行是文本
    const text = lines
      .slice(timeLineIndex + 1)
      .join('\n')
      .trim();
    
    if (!text) return null;
    
    return {
      index,
      startTime,
      endTime,
      text
    };
  }
}
