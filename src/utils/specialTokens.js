/**
 * 模型控制标记（ChatML / DeepSeek 特殊 token）
 * * 正常应由服务端过滤，部分代理或自建网关会原样返回
 */
const CONTROL_TOKEN = /<[｜|](?:begin|end)[▁_](?:of[▁_]sentence|of[▁_]text)[｜|]>|<[｜|](?:User|Assistant|System|Tool|Observation|think)[｜|]>/gi

/**
 * 去掉文本中的模型控制标记
 * @param {string} text 原文本
 * @returns {string} 清理后的文本
 */
export const stripSpecialTokens = (text) => String(text ?? '').replace(CONTROL_TOKEN, '')
