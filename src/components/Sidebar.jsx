import React from 'react'

export default function Sidebar({ conversations = [], activeId, onCreate, onSelect, onDelete }){
  return (
    <aside className="w-72 bg-gray-100 border-r p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Conversations</h2>
        <button onClick={onCreate} className="text-sm bg-blue-600 text-white px-2 py-1 rounded">New</button>
      </div>

      <div className="flex-1 overflow-auto space-y-2">
        {conversations.map(c => (
          <div key={c.id} className={`p-2 rounded cursor-pointer ${c.id === activeId ? 'bg-white shadow' : 'hover:bg-white'}`} onClick={()=>onSelect(c.id)}>
            <div className="text-sm font-medium text-gray-900 truncate">{c.title}</div>
            <div className="text-xs text-gray-500 truncate">{new Date(c.createdAt).toLocaleString()}</div>
            <div className="text-xs text-gray-600 mt-1">{(c.messages || []).map(m=>m.content).join(' • ').slice(0,120)}</div>
            <div className="mt-2 flex justify-end">
              <button onClick={(e)=>{ e.stopPropagation(); onDelete(c.id) }} className="text-xs text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}
