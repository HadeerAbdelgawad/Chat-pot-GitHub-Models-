import React, { useState, useRef, useEffect } from 'react'
import { chatApi } from '../API/chat.Api'
import Sidebar from './Sidebar'

const STORAGE_KEY = 'chat_conversations_v1'

function Message({ msg }){
  const isUser = msg.role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}> 
      <div className={`${isUser ? 'bg-blue-600 text-white' : 'bg-white text-gray-900'} max-w-[75%] p-3 rounded-lg shadow-sm` }>
        <div className="whitespace-pre-wrap">{msg.content}</div>
      </div>
    </div>
  )
}

function makeNewConversation(){
  return {
    id: String(Date.now()),
    title: 'New chat',
    createdAt: Date.now(),
    messages: [ { role: 'assistant', content: 'Hello — I\'m your assistant. Type a message to start.' } ]
  }
}

export default function Chat(){
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const listRef = useRef(null)

  const activeConv = conversations.find(c => c.id === activeId) || null
  const messages = activeConv ? activeConv.messages : []

  useEffect(()=>{
    const raw = localStorage.getItem(STORAGE_KEY)
    if(raw){
      try{
        const parsed = JSON.parse(raw)
        // support both old format (array) and new format ({ conversations, activeId })
        if(Array.isArray(parsed)){
          setConversations(parsed)
          setActiveId(parsed[0]?.id || null)
        } else if(parsed && parsed.conversations){
          setConversations(parsed.conversations)
          setActiveId(parsed.activeId || parsed.conversations[0]?.id || null)
        }
        setLoaded(true)
        return
      }catch(e){
        console.warn('failed to parse conversations', e)
      }
    }
    const first = makeNewConversation()
    setConversations([first])
    setActiveId(first.id)
    setLoaded(true)
  }, [])

  useEffect(()=>{
    // only persist after initial load to avoid overwriting stored data with empty state
    if(!loaded) return
    const payload = { conversations, activeId }
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    }catch(e){
      console.warn('failed to save conversations', e)
    }
  }, [conversations, activeId, loaded])

  useEffect(()=>{
    if(listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  },[messages, loading])

  function deriveTitle(msgs, fallback='New chat'){
    const firstUser = msgs.find(m => m.role === 'user')
    if(firstUser) return firstUser.content.slice(0,40)
    const firstAssistant = msgs.find(m => m.role === 'assistant')
    return firstAssistant ? firstAssistant.content.slice(0,40) : fallback
  }

  function saveConversationMessages(id, msgs){
    setConversations(prev => prev.map(c => c.id === id ? { ...c, messages: msgs, title: deriveTitle(msgs, c.title) } : c))
  }

  function createConversation(){
    const conv = makeNewConversation()
    setConversations(prev => [conv, ...prev])
    setActiveId(conv.id)
  }

  function deleteConversation(id){
    setConversations(prev => {
      const next = prev.filter(c => c.id !== id)
      if(next.length === 0){
        const n = makeNewConversation()
        setActiveId(n.id)
        return [n]
      }
      if(id === activeId) setActiveId(next[0].id)
      return next
    })
  }

  async function sendMessage(text){
    if(!text.trim() || !activeId) return
    const userMsg = { role: 'user', content: text.trim() }
    const conv = conversations.find(c => c.id === activeId)
    const newMessages = [...conv.messages, userMsg]
    saveConversationMessages(activeId, newMessages)
    setInput('')
    setLoading(true)

    try{
      const messagesForApi = [ { role: 'system', content: 'You are a helpful assistant' }, ...newMessages ]
      const apiReply = await chatApi(messagesForApi)
      const reply = { role: 'assistant', content: apiReply || '(no response)' }
      saveConversationMessages(activeId, [...newMessages, reply])
    }catch(err){
      console.error('chat call failed', err)
      const errText = err?.message || 'could not reach chat API.'
      saveConversationMessages(activeId, [...newMessages, { role: 'assistant', content: `Error: ${errText}` }])
    }finally{
      setLoading(false)
    }
  }

  function handleKeyDown(e){
    if(e.key === 'Enter' && !e.shiftKey){
      e.preventDefault()
      sendMessage(input)
    }
  }

  return (
    <div className="bg-gradient-to-b from-white to-gray-50 h-[80vh] flex">
      <Sidebar conversations={conversations} activeId={activeId} onCreate={createConversation} onSelect={setActiveId} onDelete={deleteConversation} />

      <div className="flex-1 flex flex-col">
        <header className="px-6 py-4 bg-gray-800 text-white flex items-center justify-between">
          <h1 className="text-lg font-semibold">{activeConv?.title || 'Chat UI'}</h1>
          <div className="flex gap-2">
            <button onClick={()=>{ if(activeId) { saveConversationMessages(activeId, [{ role: 'assistant', content: 'Conversation cleared. Say hi.' }]); } }} className="text-sm bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded">Clear</button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-auto" ref={listRef}>
          <div className="space-y-1">
            {messages.map((m, i) => (
              <Message key={i} msg={m} />
            ))}

            {loading && (
              <div className="flex justify-start mb-3">
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <div className="flex gap-1 w-10">
                    <span className="dot bg-gray-400 w-2 h-2 rounded-full animate-bounce" />
                    <span className="dot bg-gray-400 w-2 h-2 rounded-full animate-bounce delay-75" />
                    <span className="dot bg-gray-400 w-2 h-2 rounded-full animate-bounce delay-150" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="p-4 border-t bg-white">
          <div className="flex gap-3">
            <textarea
              value={input}
              onChange={e=>setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Enter to send, Shift+Enter for newline)"
              className="flex-1 resize-none rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={2}
            />

            <div className="flex items-end">
              <button onClick={()=>sendMessage(input)} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Send</button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
