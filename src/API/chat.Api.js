import axios from 'axios'

// chatApi expects an array of messages like: [{ role: 'user'|'assistant'|'system', content: '...' }, ...]
// It uses Vite env var VITE_API_KEY for the Authorization header (set this in .env.local or similar).
export const chatApi = async (messages) => {
    try {
        const url = 'https://models.github.ai/inference/chat/completions'
        const apiKey = import.meta.env.VITE_APP_API_KEY || ''

        const body = {
            model: 'openai/gpt-4o-mini',
            messages,
            temperature: 0.8,
            max_tokens: 100,
            top_p: 1,
        }

        const res = await axios.post(url, body, {
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
        })

        return res.data?.choices?.[0]?.message?.content || ''
        } catch (err) {
            // normalize error for the caller: include HTTP status and response body when available
            console.error('chatApi error', err)
            const status = err?.response?.status
            const body = err?.response?.data
            const message = status ? `HTTP ${status} - ${JSON.stringify(body)}` : err.message
            throw new Error(message)
        }
}