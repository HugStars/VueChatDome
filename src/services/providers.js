/** 供应商预设：API 地址与内置模型列表 */
export const API_PROVIDERS = {
    deepseek: {
        id: 'deepseek',
        name: 'DeepSeek',
        baseUrl: 'https://api.deepseek.com',
        models: ['deepseek-chat', 'deepseek-reasoner']
    },
    'opencode-go': {
        id: 'opencode-go',
        name: 'OpenCode Go',
        baseUrl: 'https://opencode.ai/inference/go/openai/v1',
        models: [
            'deepseek-v4.1-flash',
            'gpt-5.6-luna',
            'glm-5.4',
            'kimi-k3',
            'qwen3.8-max',
            'minimax-m4',
            'grok-4.7'
        ]
    },
    openai: {
        id: 'openai',
        name: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1',
        models: ['gpt-4o', 'gpt-4o-mini', 'o3-mini']
    },
    cloudflare: {
        id: 'cloudflare',
        name: 'Cloudflare',
        baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1',
        models: [
            '@cf/meta/llama-3.1-8b-instruct',
            '@cf/qwen/qwen1.5-14b-chat-awq',
            '@cf/openchat/openchat-3.5-0106'
        ]
    },
    openrouter: {
        id: 'openrouter',
        name: 'OpenRouter',
        baseUrl: 'https://openrouter.ai/api/v1',
        models: [
            'openai/gpt-4o',
            'anthropic/claude-3.5-sonnet',
            'deepseek/deepseek-chat'
        ]
    },
    siliconflow: {
        id: 'siliconflow',
        name: 'SiliconFlow',
        baseUrl: 'https://api.siliconflow.cn/v1',
        models: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct']
    },
    moonshot: {
        id: 'moonshot',
        name: 'Moonshot',
        baseUrl: 'https://api.moonshot.cn/v1',
        models: ['moonshot-v1-8k', 'moonshot-v1-32k']
    },
    zhipu: {
        id: 'zhipu',
        name: '智谱 AI',
        baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
        models: ['glm-4-plus', 'glm-4-flash']
    },
    dashscope: {
        id: 'dashscope',
        name: '阿里云百炼',
        baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        models: ['qwen-plus', 'qwen-max', 'qwen-turbo']
    }
}

/**
 * 读取供应商预设，未知 id 回退到 DeepSeek
 * @param {string} id 供应商 id
 * @returns {{ id: string, name: string, baseUrl: string, models: string[] }} 供应商预设
 */
export const getProvider = (id) => API_PROVIDERS[id] ?? API_PROVIDERS.deepseek
