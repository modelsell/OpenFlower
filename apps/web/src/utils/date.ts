export const padZero = (str: string, len = 2): string => {
  return str.padStart(len, '0')
}

export const toDate = (date: any): Date => {
  return new Date(date)
}
export const formatDate = (date: any, formatStr?: string): string => {
  if (!formatStr)
    formatStr = 'yyyy-MM-dd HH:mm:ss'

  date = toDate(date)

  const year = date.getFullYear().toString()
  const month = padZero((date.getMonth() + 1).toString())
  const day = padZero(date.getDate().toString())
  const hours = padZero(date.getHours().toString())
  const minutes = padZero(date.getMinutes().toString())
  const seconds = padZero(date.getSeconds().toString())

  return formatStr
    .replace(/yyyy/g, year)
    .replace(/MM/g, month)
    .replace(/dd/g, day)
    .replace(/HH/g, hours)
    .replace(/mm/g, minutes)
    .replace(/ss/g, seconds)
}

// 使用示例:
// console.log(formatDate(new Date(), 'yyyy-MM-dd HH:mm:ss'))
