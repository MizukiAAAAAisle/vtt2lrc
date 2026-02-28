# vtt2lrc

将 VTT 或 SRT 字幕文件批量转换为 LRC 歌词格式的 TypeScript CLI 工具。

## 特性

- ✅ 支持 VTT 格式解析
- ✅ 支持 SRT 格式解析
- ✅ 自动格式检测
- ✅ **批量目录转换**
- ✅ **递归扫描子目录**
- ✅ **执行前预览计划**
- ✅ **执行后生成报告**
- ✅ **报告保存为 TXT 文件**
- ✅ 移除 HTML 标签
- ✅ 合并相同时间戳的条目
- ✅ 全局 CLI 安装

## 安装

```bash
npm install
npm run build

# 全局安装（可选）
npm link
# 或
npm install -g .
```

## CLI 使用

### 单文件转换

```bash
# 基本用法（自动检测格式）
vtt2lrc subtitle.vtt

# 指定输出文件
vtt2lrc subtitle.vtt output.lrc

# 指定输入格式
vtt2lrc -f srt subtitle.srt

# 合并相同时间戳的条目
vtt2lrc -m subtitle.vtt
```

### 批量目录转换

```bash
# 转换目录下所有字幕文件
vtt2lrc ./subtitles/

# 递归扫描子目录
vtt2lrc ./subtitles/ -r

# 指定输出目录
vtt2lrc ./subtitles/ -o ./lrc/

# 扁平化输出（不保持目录结构）
vtt2lrc ./subtitles/ -o ./lrc/ --flat

# 只转换 VTT 文件
vtt2lrc ./subtitles/ -f vtt

# 跳过已存在的文件
vtt2lrc ./subtitles/ -o ./lrc/ --skip-existing

# 强制覆盖，不提示确认
vtt2lrc ./subtitles/ -o ./lrc/ --force

# 自动确认，不显示确认提示
vtt2lrc ./subtitles/ -o ./lrc/ -y

# 不保存报告文件
vtt2lrc ./subtitles/ -o ./lrc/ --no-report

# 指定报告输出目录
vtt2lrc ./subtitles/ -o ./lrc/ --report-dir ./reports/
```

### 执行流程示例

```bash
$ vtt2lrc ./assets/
========================================
VTT2LRC 批量转换计划
========================================
扫描目录: E:\Projects\vtt2lrc\assets
输出目录: E:\Projects\vtt2lrc\assets
模式: 批量目录
递归: 否

发现 2 个待转换文件:

  #  文件名                    格式    输出路径
  -- ------------------------ ------  --------------------------------
   1 01_无人的街道.mp3.vtt         VTT     01_无人的街道.mp3.lrc
   2 トラック1　導入.srt             SRT     トラック1　導入.lrc

========================================
总计: 2 个文件 (VTT: 1, SRT: 1)
========================================
是否继续? [Y/n] y

开始转换...

========================================
VTT2LRC 批量转换报告
========================================
扫描目录: E:\Projects\vtt2lrc\assets
输出目录: E:\Projects\vtt2lrc\assets
开始时间: 2026/02/28 22:46:23
结束时间: 2026/02/28 22:46:23
总耗时: 6ms

文件统计:
  总计: 2
  成功: 2
  失败: 0
  跳过: 0

详细结果:
  [成功]
    ✅ [VTT] 01_无人的街道.mp3.vtt → 01_无人的街道.mp3.lrc  (80 行), 3ms
    ✅ [SRT] トラック1　導入.srt → トラック1　導入.lrc  (76 行), 2ms

========================================
报告已保存: vtt2lrc-report-2026-02-28T14-46-23.txt
========================================
```

## CLI 参数

| 参数 | 短参 | 说明 |
|------|------|------|
| `--output` | `-o` | 指定输出目录 |
| `--recursive` | `-r` | 递归扫描子目录 |
| `--flat` | - | 扁平化输出（不保持目录结构） |
| `--format` | `-f` | 只转换指定格式 (vtt/srt/all) |
| `--skip-existing` | - | 跳过已存在的文件 |
| `--force` | - | 强制覆盖 |
| `--yes` | `-y` | 自动确认，跳过提示 |
| `--no-report` | - | 不保存报告文件 |
| `--report-dir` | - | 指定报告输出目录 |
| `--merge` | `-m` | 合并相同时间戳的条目 |
| `--keep-html` | - | 保留 HTML 标签 |
| `--help` | `-h` | 显示帮助 |
| `--version` | `-v` | 显示版本 |

## API 使用

```typescript
import { 
  convertToLrc, 
  convertToLrcAuto, 
  batchConvert,
  VttParser, 
  SrtParser, 
  LrcConverter,
  scanDirectory,
  BatchConverter
} from 'vtt2lrc';

// 单文件转换 - 自动检测格式
const result = convertToLrcAuto(vttContent);
console.log(result.lrc);      // LRC 内容
console.log(result.format);   // 检测到的格式: 'vtt' | 'srt'

// 单文件转换 - 指定格式
const lrc = convertToLrc(srtContent, 'srt', {
  mergeSameTime: false,
  removeHtml: true,
  trimWhitespace: true
});

// 批量转换
const batchResult = await batchConvert('./subtitles/', {
  outputDir: './lrc/',
  recursive: true,
  skipExisting: false,
  mergeSameTime: true
});

console.log(batchResult.stats);
// { total: 10, success: 10, failed: 0, skipped: 0, vttCount: 5, srtCount: 5 }

// 使用单独的解析器和转换器
const parser = new VttParser();
const entries = parser.parse(vttContent);

const converter = new LrcConverter({ removeHtml: true });
const lrcContent = converter.convert(entries);

// 扫描目录
const files = scanDirectory('./subtitles/', { recursive: true });
// files: [{ path, name, format, relativePath }, ...]
```

## LRC 格式说明

LRC 是一种歌词文件格式，时间戳格式为 `[mm:ss.xx]`：

```
[00:15.40]我说你...快起来
[00:19.89]快起来...叫你快起来啦
[00:26.80]哈...终于醒了
```

## 项目结构

```
src/
├── types.ts              # 类型定义
├── index.ts              # 主入口/库导出
├── cli.ts                # 命令行工具
├── taskManager.ts        # 任务管理器
├── batchConverter.ts     # 批量转换核心
├── reporter.ts           # 报告生成器
├── parsers/
│   ├── vttParser.ts      # VTT 解析器
│   └── srtParser.ts      # SRT 解析器
├── converters/
│   └── lrcConverter.ts   # LRC 转换器
└── utils/
    ├── scanner.ts        # 文件扫描器
    ├── time.ts           # 时间格式工具
    └── text.ts           # 文本处理工具
```

## 测试文件

项目包含以下测试文件：

| 文件 | 格式 | 说明 |
|------|------|------|
| `assets/01_无人的街道.mp3.vtt` | VTT | 日文游戏字幕 |
| `assets/トラック1　導入.srt` | SRT | 日文音声字幕 |

## License

MIT
