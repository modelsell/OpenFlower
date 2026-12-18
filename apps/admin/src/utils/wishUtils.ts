const wishUtils = {
  /**
   * @description:传入 url 下载文件
   */
  downloadFile(url: string) {
    const a = document.createElement("a")
    a.href = url
    a.download = ""
    a.click()
  },
}

export default wishUtils
