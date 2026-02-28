import * as path from 'path';
import { FileInfo, ConversionTask, BatchOptions } from './types';

/**
 * 任务管理器
 * 负责创建和管理转换任务
 */
export class TaskManager {
  private tasks: ConversionTask[] = [];
  private inputDir: string;
  private outputDir: string;
  private options: BatchOptions;
  
  constructor(inputDir: string, options: BatchOptions = {}) {
    this.inputDir = path.resolve(inputDir);
    this.outputDir = options.outputDir 
      ? path.resolve(options.outputDir)
      : this.inputDir;
    this.options = options;
  }
  
  /**
   * 创建任务列表
   */
  createTasks(files: FileInfo[]): ConversionTask[] {
    this.tasks = files.map((file, index) => {
      const outputPath = this.generateOutputPath(file);
      
      return {
        id: index + 1,
        source: file,
        outputPath,
        status: 'pending'
      };
    });
    
    return this.tasks;
  }
  
  /**
   * 生成输出文件路径
   */
  private generateOutputPath(file: FileInfo): string {
    const { flat = false, outputExt = '.lrc' } = this.options;
    
    // 获取文件名（不含扩展名）
    const baseName = path.basename(file.name, path.extname(file.name));
    const outputName = baseName + outputExt;
    
    if (flat) {
      // 扁平化输出：所有文件放在输出目录根目录
      return path.join(this.outputDir, outputName);
    } else {
      // 保持目录结构
      const relativeDir = path.dirname(file.relativePath);
      if (relativeDir === '.') {
        return path.join(this.outputDir, outputName);
      } else {
        return path.join(this.outputDir, relativeDir, outputName);
      }
    }
  }
  
  /**
   * 检查任务是否可以执行
   */
  checkTask(task: ConversionTask): { canExecute: boolean; reason?: string } {
    const fs = require('fs');
    
    // 检查源文件是否存在
    if (!fs.existsSync(task.source.path)) {
      return { canExecute: false, reason: 'Source file not found' };
    }
    
    // 检查输出文件是否已存在
    if (fs.existsSync(task.outputPath)) {
      if (this.options.skipExisting) {
        return { canExecute: false, reason: 'Output file already exists' };
      }
      if (!this.options.force) {
        return { canExecute: false, reason: 'Output file already exists (use --force to overwrite)' };
      }
    }
    
    return { canExecute: true };
  }
  
  /**
   * 获取所有任务
   */
  getTasks(): ConversionTask[] {
    return this.tasks;
  }
  
  /**
   * 获取待处理任务
   */
  getPendingTasks(): ConversionTask[] {
    return this.tasks.filter(t => t.status === 'pending');
  }
  
  /**
   * 更新任务状态
   */
  updateTask(taskId: number, updates: Partial<ConversionTask>): void {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      Object.assign(task, updates);
    }
  }
  
  /**
   * 获取任务统计
   */
  getStats() {
    const stats = {
      total: this.tasks.length,
      pending: 0,
      processing: 0,
      success: 0,
      failed: 0,
      skipped: 0,
      vttCount: 0,
      srtCount: 0
    };
    
    for (const task of this.tasks) {
      stats[task.status]++;
      if (task.source.format === 'vtt') {
        stats.vttCount++;
      } else {
        stats.srtCount++;
      }
    }
    
    return stats;
  }
  
  /**
   * 获取输入目录
   */
  getInputDir(): string {
    return this.inputDir;
  }
  
  /**
   * 获取输出目录
   */
  getOutputDir(): string {
    return this.outputDir;
  }
}
