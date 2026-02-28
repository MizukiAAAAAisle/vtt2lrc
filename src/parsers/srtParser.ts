import { SubtitleEntry, Parser } from '../types';
import { timeToMs } from '../utils/time';

/**
 * SRT 解析器
 */
export class SrtParser implements Parser {
  parse(content: string): SubtitleEntry[] {
    const entries: SubtitleEntry[] = [];
    
    // 移除 BOM 字符
    const normalized = content.replace(/^\uFEFF/, '');
    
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
    if (lines.length < 2) return null;
    
    // 第一行是序号
    const indexMatch = lines[0].trim().match(/^(\d+)$/);
    if (!indexMatch) return null;
    
    const index = parseInt(indexMatch[1], 10);
    
    // 第二行是时间
    const timeMatch = lines[1].match(
      /^(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/
    );
    
    if (!timeMatch) return null;
    
    const startTime = timeToMs(timeMatch[1]);
    const endTime = timeToMs(timeMatch[2]);
    
    // 剩余行是文本
    const text = lines
      .slice(2)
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
