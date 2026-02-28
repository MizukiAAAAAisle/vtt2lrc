import { VttParser } from './parsers/vttParser';
import { SrtParser } from './parsers/srtParser';
import { LrcConverter } from './converters/lrcConverter';
import { 
  InputFormat, 
  Parser, 
  ConverterOptions, 
  SubtitleEntry,
  BatchOptions,
  BatchResult,
  FileInfo,
  ScanOptions
} from './types';

export { VttParser, SrtParser, LrcConverter };
export * from './types';
export { scanDirectory, scanFile, scanInput } from './utils/scanner';
export { TaskManager } from './taskManager';
export { BatchConverter } from './batchConverter';
export { Reporter } from './reporter';

/**
 * 获取对应格式的解析器
 */
function getParser(format: InputFormat): Parser {
  switch (format) {
    case 'vtt':
      return new VttParser();
    case 'srt':
      return new SrtParser();
    default:
      throw new Error(`Unsupported format: ${format}`);
  }
}

/**
 * 将字幕内容转换为 LRC
 */
export function convertToLrc(
  content: string,
  format: InputFormat,
  options?: ConverterOptions
): string {
  const parser = getParser(format);
  const entries = parser.parse(content);
  
  const converter = new LrcConverter(options);
  return converter.convert(entries);
}

/**
 * 自动检测格式并转换
 */
export function convertToLrcAuto(
  content: string,
  options?: ConverterOptions
): { lrc: string; format: InputFormat } {
  // 检测格式
  const trimmed = content.trim();
  
  if (trimmed.startsWith('WEBVTT')) {
    return {
      lrc: convertToLrc(content, 'vtt', options),
      format: 'vtt'
    };
  }
  
  // SRT 格式检测（以数字序号开头，然后是时间行）
  const firstLines = trimmed.split('\n').slice(0, 3);
  if (firstLines.length >= 2 && /^\d+$/.test(firstLines[0].trim())) {
    const timePattern = /^\d{2}:\d{2}:\d{2},\d{3}\s*-->\s*\d{2}:\d{2}:\d{2},\d{3}/;
    if (timePattern.test(firstLines[1].trim())) {
      return {
        lrc: convertToLrc(content, 'srt', options),
        format: 'srt'
      };
    }
  }
  
  throw new Error('Unable to detect subtitle format');
}

/**
 * 批量转换（便捷函数）
 */
export async function batchConvert(
  inputDir: string,
  options?: BatchOptions
): Promise<BatchResult> {
  const { scanInput } = await import('./utils/scanner');
  const { BatchConverter } = await import('./batchConverter');
  
  const [files] = scanInput(inputDir, options);
  const converter = new BatchConverter(inputDir, options);
  return converter.convert(files);
}
