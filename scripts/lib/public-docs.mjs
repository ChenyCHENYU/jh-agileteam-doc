// 公开文档的已知项目标识与内网地址。检查包含代码块，报错只输出位置。
const privateIp = /(?<![\d.])(?:10\.\d+|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d+\.\d+(?!\d|\.\d)/
const projectName = /华新|派克新能|walsin|huaxin/i

export function hasPrivateExample(line) {
  return projectName.test(line) || privateIp.test(line)
}

// 普通链接和 redirect_url 都保留环境、路径和编码分隔符。
export function publicMobileExample(source) {
  return source
    .replace(/(%2f)?(?:[a-z0-9-]+\.)*walsin\.com\.cn/gi, (host, separator) => {
      const env = host.match(/-(dev|sit|uat|pre|prd|prod)\./i)?.[1].toLowerCase()
      return (separator ?? "") + (env ? "mobile-" + env : "mobile") + ".example.com"
    })
    .replaceAll("华新移动端门户", "移动端门户")
    .replaceAll("华新正式消息", "项目正式消息")
    .replaceAll("华新客户项目", "示例项目")
    .replaceAll("华新客户不允许个人账号方式，因此当前项目不启用、不配置也不验收该通道。", "示例项目禁用个人账号通知，使用群机器人通道。")
    .replaceAll("；华新客户跳过此项。", "。")
}
