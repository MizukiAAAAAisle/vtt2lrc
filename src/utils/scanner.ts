import * as fs from 'fs';
import * as path from 'path';
import { FileInfo, InputFormat, ScanOptions } from '../types';

/**
 * 检测文件格式
 */
export function detectFormat(filePath: string): InputFormat | null {
  const ext = path.extname(filePath).toLowerCase();
  
  if (ext === '.vtt') return 'vtt';
  if (ext === '.srt') return 'srt';
  
  return null;
}

/**
 * 扫描目录中的字幕文件
 */
export function scanDirectory(
  inputDir: string,
  options: ScanOptions = {}
): FileInfo[] {
  const { recursive = false, formatFilter = 'all' } = options;
  const files: FileInfo[] = [];
  
  // 规范化输入路径
  const absoluteInputDir = path.resolve(inputDir);
  
  // 检查目录是否存在
  if (!fs.existsSync(absoluteInputDir)) {
    throw new Error(`Directory not found: ${inputDir}`);
  }
  
  if (!fs.statSync(absoluteInputDir).isDirectory()) {
    throw new Error(`Not a directory: ${inputDir}`);
  }
  
  function scanDir(currentDir: string) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relativePath = path.relative(absoluteInputDir, fullPath);
      
      if (entry.isDirectory() && recursive) {
        scanDir(fullPath);
      } else if (entry.isFile()) {
        const format = detectFormat(entry.name);
        
        if (format) {
          // 格式过滤
          if (formatFilter !== 'all' && format !== formatFilter) {
            continue;
          }
          
          files.push({
            path: fullPath,
            name: entry.name,
            format,
            relativePath
          });
        }
      }
    }
  }
  
  scanDir(absoluteInputDir);
  
  // 按路径排序
  files.sort((a, b) => a.path.localeCompare(b.path));
  
  return files;
}

/**
 * 扫描单个文件
 */
export function scanFile(filePath: string): FileInfo {
  const absolutePath = path.resolve(filePath);
  
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  
  if (!fs.statSync(absolutePath).isFile()) {
    throw new Error(`Not a file: ${filePath}`);
  }
  
  const format = detectFormat(filePath);
  
  if (!format) {
    throw new Error(`Unsupported file format: ${path.extname(filePath)}`);
  }
  
  return {
    path: absolutePath,
    name: path.basename(filePath),
    format,
    relativePath: path.basename(filePath)
  };
}

/**
 * 自动检测输入类型并扫描
 * @returns [文件列表, 是否为批量模式]
 */
export function scanInput(
  inputPath: string,
  options: ScanOptions = {}
): [FileInfo[], boolean] {
  const absolutePath = path.resolve(inputPath);
  
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Path not found: ${inputPath}`);
  }
  
  const stat = fs.statSync(absolutePath);
  
  if (stat.isDirectory()) {
    // 批量模式：扫描目录
    const files = scanDirectory(inputPath, options);
    return [files, true];
  } else {
    // 单文件模式
    const file = scanFile(inputPath);
    return [[file], false];
  }
}
