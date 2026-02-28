import * as fs from 'fs';
import * as path from 'path';
import { BatchResult, ConversionTask, ReportOptions } from './types';

/**
 * 格式化时间
 */
function formatTime(date: Date): string {
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * 格式化持续时间
 */
function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  const seconds = (ms / 1000).toFixed(2);
  return `${seconds}s`;
}

/**
 * 状态图标
 */
function statusIcon(status: string): string {
  switch (status) {
    case 'success': return '✅';
    case 'failed': return '❌';
    case 'skipped': return '⏭️';
    case 'processing': return '⏳';
    default: return '⏸️';
  }
}

/**
 * 状态文本
 */
function statusText(status: string): string {
  switch (status) {
    case 'success': return '成功';
    case 'failed': return '失败';
    case 'skipped': return '跳过';
    case 'processing': return '处理中';
    default: return '待处理';
  }
}

/**
 * 报告生成器
 */
export class Reporter {
  private options: ReportOptions;
  
  constructor(options: ReportOptions = {}) {
    this.options = {
      saveToFile: true,
      console: true,
      reportDir: '.',
      ...options
    };
  }
  
  /**
   * 生成计划预览（执行前）
   */
  generatePlanPreview(result: BatchResult, isBatch: boolean): string {
    const lines: string[] = [];
    
    lines.push('========================================');
    lines.push('VTT2LRC 批量转换计划');
    lines.push('========================================');
    lines.push(`扫描目录: ${result.inputDir}`);
    lines.push(`输出目录: ${result.outputDir}`);
    lines.push(`模式: ${isBatch ? '批量目录' : '单文件'}`);
    
    if (isBatch) {
      lines.push(`递归: ${result.stats.total > 0 ? '是' : '否'}`);
    }
    
    lines.push('');
    
    if (result.tasks.length === 0) {
      lines.push('未发现可转换的字幕文件。');
    } else {
      lines.push(`发现 ${result.tasks.length} 个待转换文件:`);
      lines.push('');
      lines.push('  #  文件名                    格式    输出路径');
      lines.push('  -- ------------------------ ------  --------------------------------');
      
      result.tasks.forEach((task, index) => {
        const num = (index + 1).toString().padStart(2, ' ');
        const name = this.truncate(task.source.name, 24).padEnd(24, ' ');
        const format = task.source.format.toUpperCase().padEnd(6, ' ');
        const outputName = path.basename(task.outputPath);
        const outputRelative = path.relative(result.outputDir, task.outputPath);
        
        lines.push(`  ${num} ${name} ${format}  ${outputRelative}`);
      });
      
      lines.push('');
      lines.push('========================================');
      lines.push(`总计: ${result.stats.total} 个文件 (VTT: ${result.stats.vttCount}, SRT: ${result.stats.srtCount})`);
    }
    
    lines.push('========================================');
    
    return lines.join('\n');
  }
  
  /**
   * 生成执行结果报告（执行后）
   */
  generateResultReport(result: BatchResult): string {
    const lines: string[] = [];
    
    lines.push('========================================');
    lines.push('VTT2LRC 批量转换报告');
    lines.push('========================================');
    lines.push(`扫描目录: ${result.inputDir}`);
    lines.push(`输出目录: ${result.outputDir}`);
    lines.push(`开始时间: ${formatTime(result.startTime)}`);
    lines.push(`结束时间: ${formatTime(result.endTime)}`);
    lines.push(`总耗时: ${formatDuration(result.totalDuration)}`);
    lines.push('');
    
    // 统计
    lines.push('文件统计:');
    lines.push(`  总计: ${result.stats.total}`);
    lines.push(`  成功: ${result.stats.success}`);
    lines.push(`  失败: ${result.stats.failed}`);
    lines.push(`  跳过: ${result.stats.skipped}`);
    lines.push('');
    
    // 详细结果
    lines.push('详细结果:');
    
    const successTasks = result.tasks.filter(t => t.status === 'success');
    const failedTasks = result.tasks.filter(t => t.status === 'failed');
    const skippedTasks = result.tasks.filter(t => t.status === 'skipped');
    
    if (successTasks.length > 0) {
      lines.push('');
      lines.push('  [成功]');
      successTasks.forEach(task => {
        const entryInfo = task.entryCount !== undefined ? `(${task.entryCount} 行)` : '';
        const durationInfo = task.duration !== undefined ? `${task.duration}ms` : '';
        const info = [entryInfo, durationInfo].filter(Boolean).join(', ');
        const infoStr = info ? `  ${info}` : '';
        
        lines.push(`    ${statusIcon('success')} [${task.source.format.toUpperCase()}] ${task.source.name} → ${path.basename(task.outputPath)}${infoStr}`);
      });
    }
    
    if (failedTasks.length > 0) {
      lines.push('');
      lines.push('  [失败]');
      failedTasks.forEach(task => {
        lines.push(`    ${statusIcon('failed')} [${task.source.format.toUpperCase()}] ${task.source.name}`);
        lines.push(`       错误: ${task.error || 'Unknown error'}`);
      });
    }
    
    if (skippedTasks.length > 0) {
      lines.push('');
      lines.push('  [跳过]');
      skippedTasks.forEach(task => {
        lines.push(`    ${statusIcon('skipped')} [${task.source.format.toUpperCase()}] ${task.source.name}`);
        if (task.error) {
          lines.push(`       原因: ${task.error}`);
        }
      });
    }
    
    lines.push('');
    lines.push('========================================');
    
    return lines.join('\n');
  }
  
  /**
   * 生成 TXT 报告文件内容
   */
  generateTxtReport(result: BatchResult): string {
    const lines: string[] = [];
    
    lines.push('VTT2LRC 批量转换报告');
    lines.push('========================================');
    lines.push(`生成时间: ${formatTime(new Date())}`);
    lines.push('');
    
    // 配置信息
    lines.push('[配置信息]');
    lines.push(`扫描目录: ${result.inputDir}`);
    lines.push(`输出目录: ${result.outputDir}`);
    lines.push(`开始时间: ${formatTime(result.startTime)}`);
    lines.push(`结束时间: ${formatTime(result.endTime)}`);
    lines.push('');
    
    // 统计
    lines.push('[统计]');
    lines.push(`总计: ${result.stats.total}`);
    lines.push(`成功: ${result.stats.success}`);
    lines.push(`失败: ${result.stats.failed}`);
    lines.push(`跳过: ${result.stats.skipped}`);
    lines.push(`VTT: ${result.stats.vttCount}`);
    lines.push(`SRT: ${result.stats.srtCount}`);
    lines.push(`耗时: ${formatDuration(result.totalDuration)}`);
    lines.push('');
    
    // 成功列表
    lines.push('[成功列表]');
    const successTasks = result.tasks.filter(t => t.status === 'success');
    if (successTasks.length > 0) {
      successTasks.forEach((task, index) => {
        const entryInfo = task.entryCount !== undefined ? `, ${task.entryCount} 行` : '';
        lines.push(`${index + 1}. ${task.source.name} → ${path.basename(task.outputPath)} (${task.source.format.toUpperCase()}${entryInfo})`);
      });
    } else {
      lines.push('(无)');
    }
    lines.push('');
    
    // 失败列表
    lines.push('[失败列表]');
    const failedTasks = result.tasks.filter(t => t.status === 'failed');
    if (failedTasks.length > 0) {
      failedTasks.forEach((task, index) => {
        lines.push(`${index + 1}. ${task.source.name}`);
        lines.push(`   错误: ${task.error || 'Unknown error'}`);
      });
    } else {
      lines.push('(无)');
    }
    lines.push('');
    
    // 跳过列表
    lines.push('[跳过列表]');
    const skippedTasks = result.tasks.filter(t => t.status === 'skipped');
    if (skippedTasks.length > 0) {
      skippedTasks.forEach((task, index) => {
        lines.push(`${index + 1}. ${task.source.name}`);
        if (task.error) {
          lines.push(`   原因: ${task.error}`);
        }
      });
    } else {
      lines.push('(无)');
    }
    
    return lines.join('\n');
  }
  
  /**
   * 输出报告
   */
  outputReport(result: BatchResult, isBatch: boolean): string | null {
    let reportPath: string | null = null;
    
    // 控制台输出
    if (this.options.console) {
      const report = this.generateResultReport(result);
      console.log(report);
    }
    
    // 保存到文件
    if (this.options.saveToFile) {
      const reportContent = this.generateTxtReport(result);
      const timestamp = result.endTime.toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const reportDir = this.options.reportDir || '.';
      
      // 确保目录存在
      if (!fs.existsSync(reportDir)) {
        fs.mkdirSync(reportDir, { recursive: true });
      }
      
      reportPath = path.join(reportDir, `vtt2lrc-report-${timestamp}.txt`);
      fs.writeFileSync(reportPath, reportContent, 'utf-8');
      
      if (this.options.console) {
        console.log(`报告已保存: ${reportPath}`);
        console.log('========================================');
      }
    }
    
    return reportPath;
  }
  
  /**
   * 截断字符串
   */
  private truncate(str: string, maxLen: number): string {
    if (str.length <= maxLen) return str;
    return str.slice(0, maxLen - 3) + '...';
  }
}
