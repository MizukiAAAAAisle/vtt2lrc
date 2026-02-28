#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { scanInput, scanFile } from './utils/scanner';
import { BatchConverter } from './batchConverter';
import { Reporter } from './reporter';
import { BatchOptions, InputFormat, FileInfo } from './types';
import { convertToLrc, convertToLrcAuto } from './index';

interface CliOptions extends BatchOptions {
  help?: boolean;
  version?: boolean;
  yes?: boolean;
  noReport?: boolean;
  reportDir?: string;
}

function showHelp(): void {
  console.log(`
Usage: vtt2lrc [options] <input-path> [output-path]

Convert VTT or SRT subtitle files to LRC format.

Options:
  -o, --output <dir>       Output directory (default: same as input)
  -r, --recursive          Scan subdirectories recursively
  --flat                   Flat output (don't preserve directory structure)
  -f, --format <format>    Filter by format: vtt|srt|all (default: all)
  --skip-existing          Skip existing output files
  --force                  Force overwrite without confirmation
  -y, --yes                Skip confirmation prompt
  --no-report              Don't save report file
  --report-dir <dir>       Report output directory (default: current)
  -m, --merge              Merge entries with same timestamp
  --keep-html              Keep HTML tags in output
  -h, --help               Show this help message
  -v, --version            Show version

Examples:
  # Single file
  vtt2lrc subtitle.vtt
  vtt2lrc subtitle.vtt output.lrc

  # Batch conversion
  vtt2lrc ./subtitles/
  vtt2lrc ./subtitles/ -o ./lrc/ -r
  vtt2lrc ./subtitles/ -f srt --skip-existing
`);
}

function showVersion(): void {
  const pkg = require('../package.json');
  console.log(`vtt2lrc v${pkg.version}`);
}

function parseArgs(args: string[]): { options: CliOptions; inputPath: string | null; outputPath: string | null } {
  const options: CliOptions = {
    formatFilter: 'all',
    recursive: false,
    flat: false,
    skipExisting: false,
    force: false,
    mergeSameTime: false,
    removeHtml: true,
    trimWhitespace: true,
    outputExt: '.lrc',
    yes: false,
    noReport: false,
    help: false,
    version: false
  };
  
  let inputPath: string | null = null;
  let outputPath: string | null = null;
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '-h':
      case '--help':
        options.help = true;
        break;
        
      case '-v':
      case '--version':
        options.version = true;
        break;
        
      case '-o':
      case '--output':
        options.outputDir = args[++i];
        break;
        
      case '-r':
      case '--recursive':
        options.recursive = true;
        break;
        
      case '--flat':
        options.flat = true;
        break;
        
      case '-f':
      case '--format':
        const format = args[++i] as InputFormat | 'all';
        if (format !== 'vtt' && format !== 'srt' && format !== 'all') {
          console.error(`Error: Invalid format "${format}". Use "vtt", "srt", or "all".`);
          process.exit(1);
        }
        options.formatFilter = format;
        break;
        
      case '--skip-existing':
        options.skipExisting = true;
        break;
        
      case '--force':
        options.force = true;
        break;
        
      case '-y':
      case '--yes':
        options.yes = true;
        break;
        
      case '--no-report':
        options.noReport = true;
        break;
        
      case '--report-dir':
        options.reportDir = args[++i];
        break;
        
      case '-m':
      case '--merge':
        options.mergeSameTime = true;
        break;
        
      case '--keep-html':
        options.removeHtml = false;
        break;
        
      default:
        if (!arg.startsWith('-')) {
          if (!inputPath) {
            inputPath = arg;
          } else if (!outputPath) {
            outputPath = arg;
          }
        }
        break;
    }
  }
  
  return { options, inputPath, outputPath };
}

async function askQuestion(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function confirm(message: string): Promise<boolean> {
  const answer = await askQuestion(message);
  return answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes' || answer === '';
}

async function runSingleFile(file: FileInfo, outputPath: string | null, options: CliOptions): Promise<void> {
  console.log(`Converting: ${file.name}`);
  
  try {
    const content = fs.readFileSync(file.path, 'utf-8');
    
    let lrc: string;
    if (options.formatFilter && options.formatFilter !== 'all') {
      lrc = convertToLrc(content, options.formatFilter as InputFormat, {
        mergeSameTime: options.mergeSameTime,
        removeHtml: options.removeHtml,
        trimWhitespace: options.trimWhitespace
      });
    } else {
      const result = convertToLrcAuto(content, {
        mergeSameTime: options.mergeSameTime,
        removeHtml: options.removeHtml,
        trimWhitespace: options.trimWhitespace
      });
      lrc = result.lrc;
      console.log(`Detected format: ${result.format.toUpperCase()}`);
    }
    
    // 确定输出路径
    if (!outputPath) {
      const baseName = path.basename(file.name, path.extname(file.name));
      outputPath = path.join(path.dirname(file.path), baseName + '.lrc');
    }
    
    // 检查是否已存在
    if (fs.existsSync(outputPath) && !options.force) {
      if (options.skipExisting) {
        console.log(`Skipped: ${outputPath} already exists`);
        return;
      }
      
      const overwrite = await confirm(`File ${outputPath} already exists. Overwrite? [Y/n] `);
      if (!overwrite) {
        console.log('Cancelled');
        return;
      }
    }
    
    fs.writeFileSync(outputPath, lrc, 'utf-8');
    console.log(`✅ Converted successfully: ${outputPath}`);
    
  } catch (error) {
    console.error(`❌ Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

async function runBatch(inputPath: string, options: CliOptions): Promise<void> {
  // 扫描输入
  const [files, isBatch] = scanInput(inputPath, {
    recursive: options.recursive,
    formatFilter: options.formatFilter
  });
  
  if (files.length === 0) {
    console.log('No subtitle files found.');
    return;
  }
  
  // 创建转换器
  const converter = new BatchConverter(inputPath, options);
  
  // 先创建任务以生成计划预览
  const taskManager = converter.getTaskManager();
  const tasks = taskManager.createTasks(files);
  
  // 构建预览结果
  const previewResult = {
    startTime: new Date(),
    endTime: new Date(),
    totalDuration: 0,
    tasks,
    stats: taskManager.getStats(),
    inputDir: taskManager.getInputDir(),
    outputDir: taskManager.getOutputDir()
  };
  
  // 显示计划预览
  const reporter = new Reporter({ console: true, saveToFile: false });
  console.log(reporter.generatePlanPreview(previewResult, isBatch));
  
  // 确认执行
  if (!options.yes && isBatch) {
    const proceed = await confirm('是否继续? [Y/n] ');
    if (!proceed) {
      console.log('已取消');
      return;
    }
    console.log('');
  }
  
  // 执行转换
  console.log('开始转换...\n');
  const result = await converter.convert(files);
  
  // 输出报告
  const resultReporter = new Reporter({
    console: true,
    saveToFile: !options.noReport,
    reportDir: options.reportDir
  });
  
  resultReporter.outputReport(result, isBatch);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const { options, inputPath, outputPath } = parseArgs(args);
  
  if (options.help) {
    showHelp();
    process.exit(0);
  }
  
  if (options.version) {
    showVersion();
    process.exit(0);
  }
  
  if (!inputPath) {
    console.error('Error: No input path specified.');
    showHelp();
    process.exit(1);
  }
  
  // 检查输入路径是否存在
  if (!fs.existsSync(inputPath)) {
    console.error(`Error: Path not found: ${inputPath}`);
    process.exit(1);
  }
  
  const stat = fs.statSync(inputPath);
  
  if (stat.isFile()) {
    // 单文件模式
    const file = scanFile(inputPath);
    await runSingleFile(file, outputPath, options);
  } else {
    // 批量模式
    await runBatch(inputPath, options);
  }
}

main().catch(error => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
