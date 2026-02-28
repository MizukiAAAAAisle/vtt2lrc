/**
 * 字幕条目
 */
export interface SubtitleEntry {
  /** 条目序号 */
  index: number;
  /** 开始时间（毫秒） */
  startTime: number;
  /** 结束时间（毫秒） */
  endTime: number;
  /** 字幕文本 */
  text: string;
}

/**
 * 支持的输入格式
 */
export type InputFormat = 'vtt' | 'srt';

/**
 * 解析器接口
 */
export interface Parser {
  parse(content: string): SubtitleEntry[];
}

/**
 * 转换器选项
 */
export interface ConverterOptions {
  /** 是否合并相同时间戳的文本 */
  mergeSameTime?: boolean;
  /** 是否移除 HTML 标签 */
  removeHtml?: boolean;
  /** 是否修剪空白 */
  trimWhitespace?: boolean;
}

// ==================== 批量转换相关类型 ====================

/**
 * 任务状态
 */
export type TaskStatus = 'pending' | 'processing' | 'success' | 'failed' | 'skipped';

/**
 * 文件信息
 */
export interface FileInfo {
  /** 文件路径 */
  path: string;
  /** 文件名 */
  name: string;
  /** 文件格式 */
  format: InputFormat;
  /** 相对路径（用于保持目录结构） */
  relativePath: string;
}

/**
 * 转换任务
 */
export interface ConversionTask {
  /** 任务 ID */
  id: number;
  /** 源文件信息 */
  source: FileInfo;
  /** 输出文件路径 */
  outputPath: string;
  /** 任务状态 */
  status: TaskStatus;
  /** 错误信息（失败时） */
  error?: string;
  /** 转换后的条目数（成功时） */
  entryCount?: number;
  /** 处理耗时（毫秒） */
  duration?: number;
}

/**
 * 扫描选项
 */
export interface ScanOptions {
  /** 是否递归扫描子目录 */
  recursive?: boolean;
  /** 指定格式过滤器 */
  formatFilter?: InputFormat | 'all';
}

/**
 * 批量转换选项
 */
export interface BatchOptions extends ConverterOptions, ScanOptions {
  /** 输出目录 */
  outputDir?: string;
  /** 是否扁平化输出 */
  flat?: boolean;
  /** 跳过已存在的文件 */
  skipExisting?: boolean;
  /** 强制覆盖 */
  force?: boolean;
  /** 输出扩展名 */
  outputExt?: string;
}

/**
 * 批量转换结果
 */
export interface BatchResult {
  /** 开始时间 */
  startTime: Date;
  /** 结束时间 */
  endTime: Date;
  /** 总耗时（毫秒） */
  totalDuration: number;
  /** 所有任务 */
  tasks: ConversionTask[];
  /** 统计 */
  stats: {
    total: number;
    success: number;
    failed: number;
    skipped: number;
    vttCount: number;
    srtCount: number;
  };
  /** 输入目录 */
  inputDir: string;
  /** 输出目录 */
  outputDir: string;
}

/**
 * 报告选项
 */
export interface ReportOptions {
  /** 是否保存到文件 */
  saveToFile?: boolean;
  /** 报告文件目录 */
  reportDir?: string;
  /** 是否输出到控制台 */
  console?: boolean;
}
