/**
 * 时间格式转换工具
 */

/**
 * 将 VTT/SRT 时间格式转换为毫秒
 * 支持格式：
 * - VTT: 00:00:15.400 或 00:15.400
 * - SRT: 00:00:15,400
 */
export function timeToMs(timeStr: string): number {
  // 统一使用点作为小数分隔符
  const normalized = timeStr.trim().replace(',', '.');
  
  const parts = normalized.split(':');
  
  if (parts.length === 3) {
    // 时:分:秒.毫秒
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    const seconds = parseFloat(parts[2]);
    return (hours * 3600 + minutes * 60 + seconds) * 1000;
  } else if (parts.length === 2) {
    // 分:秒.毫秒
    const minutes = parseInt(parts[0], 10);
    const seconds = parseFloat(parts[1]);
    return (minutes * 60 + seconds) * 1000;
  }
  
  throw new Error(`Invalid time format: ${timeStr}`);
}

/**
 * 将毫秒转换为 LRC 时间格式 [mm:ss.xx]
 */
export function msToLrcTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((ms % 1000) / 10);
  
  return `[${padZero(minutes)}:${padZero(seconds)}.${padZero(centiseconds)}]`;
}

/**
 * 补零
 */
function padZero(num: number, length: number = 2): string {
  return num.toString().padStart(length, '0');
}
