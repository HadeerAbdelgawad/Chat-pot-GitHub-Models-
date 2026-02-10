import React from 'react'
import Chat from './components/Chat'

export default function App(){
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl shadow-lg rounded-2xl overflow-hidden">
        <Chat />
      </div>
    </div>
  )
}
