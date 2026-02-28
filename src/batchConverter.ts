import * as fs from 'fs';
import * as path from 'path';
import { TaskManager } from './taskManager';
import { VttParser } from './parsers/vttParser';
import { SrtParser } from './parsers/srtParser';
import { LrcConverter } from './converters/lrcConverter';
import { 
  BatchOptions, 
  BatchResult, 
  ConversionTask, 
  FileInfo,
  InputFormat 
} from './types';

/**
 * 获取对应格式的解析器
 */
function getParser(format: InputFormat) {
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
 * 确保目录存在
 */
function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * 批量转换器
 */
export class BatchConverter {
  private taskManager: TaskManager;
  private options: BatchOptions;
  private lrcConverter: LrcConverter;
  
  constructor(inputDir: string, options: BatchOptions = {}) {
    this.taskManager = new TaskManager(inputDir, options);
    this.options = options;
    this.lrcConverter = new LrcConverter(options);
  }
  
  /**
   * 执行批量转换
   */
  async convert(files: FileInfo[]): Promise<BatchResult> {
    const startTime = new Date();
    
    // 创建任务
    const tasks = this.taskManager.createTasks(files);
    
    // 预处理：检查并标记跳过项
    for (const task of tasks) {
      const check = this.taskManager.checkTask(task);
      if (!check.canExecute) {
        if (check.reason?.includes('already exists')) {
          this.taskManager.updateTask(task.id, { 
            status: 'skipped',
            error: check.reason
          });
        }
      }
    }
    
    // 执行转换
    for (const task of tasks) {
      if (task.status === 'skipped') continue;
      
      await this.processTask(task);
    }
    
    const endTime = new Date();
    const totalDuration = endTime.getTime() - startTime.getTime();
    
    const stats = this.taskManager.getStats();
    
    return {
      startTime,
      endTime,
      totalDuration,
      tasks,
      stats: {
        total: stats.total,
        success: stats.success,
        failed: stats.failed,
        skipped: stats.skipped,
        vttCount: stats.vttCount,
        srtCount: stats.srtCount
      },
      inputDir: this.taskManager.getInputDir(),
      outputDir: this.taskManager.getOutputDir()
    };
  }
  
  /**
   * 处理单个任务
   */
  private async processTask(task: ConversionTask): Promise<void> {
    const taskStartTime = Date.now();
    
    try {
      this.taskManager.updateTask(task.id, { status: 'processing' });
      
      // 读取源文件
      const content = fs.readFileSync(task.source.path, 'utf-8');
      
      // 解析
      const parser = getParser(task.source.format);
      const entries = parser.parse(content);
      
      // 转换
      const lrcContent = this.lrcConverter.convert(entries);
      
      // 确保输出目录存在
      ensureDir(path.dirname(task.outputPath));
      
      // 写入文件
      fs.writeFileSync(task.outputPath, lrcContent, 'utf-8');
      
      const duration = Date.now() - taskStartTime;
      
      this.taskManager.updateTask(task.id, {
        status: 'success',
        entryCount: entries.length,
        duration
      });
      
    } catch (error) {
      const duration = Date.now() - taskStartTime;
      
      this.taskManager.updateTask(task.id, {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
        duration
      });
    }
  }
  
  /**
   * 获取任务管理器
   */
  getTaskManager(): TaskManager {
    return this.taskManager;
  }
}
