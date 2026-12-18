/**
 * 时间格式化工具函数
 */

/**
 * 格式化日期时间
 * @param dateTime 日期时间字符串或Date对象
 * @param format 格式化模板，默认为 'YYYY-MM-DD HH:mm:ss'
 * @returns 格式化后的时间字符串
 */
export function formatDateTime(dateTime: string | Date, format = 'YYYY-MM-DD HH:mm:ss'): string {
  if (!dateTime) return ''

  const date = new Date(dateTime)

  // 检查日期是否有效
  if (isNaN(date.getTime())) {
    return ''
  }

  let result = format.replace('YYYY', date.getFullYear().toString())
  result = result.replace('MM', (`0${date.getMonth() + 1}`).slice(-2))
  result = result.replace('DD', (`0${date.getDate()}`).slice(-2))
  result = result.replace('HH', (`0${date.getHours()}`).slice(-2))
  result = result.replace('mm', (`0${date.getMinutes()}`).slice(-2))
  result = result.replace('ss', (`0${date.getSeconds()}`).slice(-2))

  return result
}

/**
 * 格式化日期
 * @param date 日期字符串或Date对象
 * @returns 格式化后的日期字符串 YYYY-MM-DD
 */
export function formatDate(date: string | Date): string {
  return formatDateTime(date, 'YYYY-MM-DD')
}

/**
 * 格式化时间
 * @param time 时间字符串或Date对象
 * @returns 格式化后的时间字符串 HH:mm:ss
 */
export function formatTime(time: string | Date): string {
  return formatDateTime(time, 'HH:mm:ss')
}

/**
 * 获取相对时间描述
 * @param dateTime 日期时间字符串或Date对象
 * @returns 相对时间描述，如：刚刚、1分钟前、1小时前等
 */
export function getRelativeTime(dateTime: string | Date): string {
  if (!dateTime) return ''

  const date = new Date(dateTime)
  const now = new Date()
  const diff = now.getTime() - date.getTime()

  if (diff < 60000) { // 1分钟内
    return '刚刚'
  } else if (diff < 3600000) { // 1小时内
    return `${Math.floor(diff / 60000)}分钟前`
  } else if (diff < 86400000) { // 1天内
    return `${Math.floor(diff / 3600000)}小时前`
  } else if (diff < 2592000000) { // 30天内
    return `${Math.floor(diff / 86400000)}天前`
  } else {
    return formatDate(date)
  }
}