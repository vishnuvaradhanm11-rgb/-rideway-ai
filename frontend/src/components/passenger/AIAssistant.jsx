import React, { useState, useRef, useEffect } from 'react'
import { formatBookingTime } from '../../utils/timeUtils'

const AIAssistant = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Hello! I\'m RideWay AI assistant. How can I help you today?',
      timestamp: new Date().toISOString()
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const suggestedPrompts = [
    'Find rides from Coimbatore to Chennai',
    'What rides are available today?',
    'Book me a ride to Salem',
    'Show my recent bookings'
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const getUserId = () => localStorage.getItem('rideway_user_id') || ''

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMessage = {
      id: messages.length + 1,
      role: 'user',
      content: inputValue,
      timestamp: new Date().toISOString()
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const response = await fetch('http://localhost:8000/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          userId: getUserId()
        })
      })
      const data = await response.json()

      const assistantMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: data.reply || 'Sorry, I could not process your request.',
        timestamp: new Date().toISOString()
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (err) {
      // Safe error handling - never render error object directly
      const errorMsg = err?.message || 'Connection error. Please try again.'
      const assistantMessage = {
        id: messages.length + 2,
        role: 'assistant',
        content: String(errorMsg),
        timestamp: new Date().toISOString()
      }
      setMessages((prev) => [...prev, assistantMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestedPrompt = (prompt) => {
    setInputValue(prompt)
  }

  return (
    <div
      style={{
        maxWidth: '700px',
        height: '70vh',
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: "'Inter', -apple-system, sans-serif",
        fontSize: '14px',
        color: '#374151',
        lineHeight: 1.6
      }}
    >
      {/* Messages Area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {messages.map((message) => (
          <div
            key={message.id}
            style={{
              display: 'flex',
              justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: message.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div
                style={{
                  maxWidth: '70%',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  background: message.role === 'user' ? '#16a34a' : '#f1f5f9',
                  color: message.role === 'user' ? 'white' : '#1f2937',
                  fontSize: '14px',
                  lineHeight: '1.5',
                  wordBreak: 'break-word'
                }}
              >
                {/* Safe string rendering - never render error objects */}
                {String(message.content || '')}
              </div>
              <span style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                {formatBookingTime(message.timestamp)}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                background: '#f1f5f9',
                color: '#1f2937',
                fontSize: '14px'
              }}
            >
              Thinking...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts (show when initial state) */}
      {messages.length === 1 && !loading && (
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap'
          }}
        >
          {suggestedPrompts.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSuggestedPrompt(prompt)}
              style={{
                padding: '8px 12px',
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#64748b',
                cursor: 'pointer',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#e2e8f0'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = '#f1f5f9'
              }}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div
        style={{
          padding: '12px 20px',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          gap: '8px',
          background: 'white'
        }}
      >
        <input
          type="text"
          placeholder="Ask me anything..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !loading) {
              handleSendMessage()
            }
          }}
          disabled={loading}
          style={{
            flex: 1,
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px',
            fontFamily: 'inherit',
            outline: 'none',
            opacity: loading ? 0.6 : 1
          }}
          onFocus={(e) => {
            e.target.style.borderColor = '#16a34a'
            e.target.style.boxShadow = '0 0 0 3px rgba(22, 163, 74, 0.1)'
          }}
          onBlur={(e) => {
            e.target.style.borderColor = '#e2e8f0'
            e.target.style.boxShadow = 'none'
          }}
        />
        <button
          onClick={handleSendMessage}
          disabled={loading || !inputValue.trim()}
          style={{
            padding: '10px 16px',
            background: loading || !inputValue.trim() ? '#9ca3af' : '#16a34a',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: loading || !inputValue.trim() ? 'not-allowed' : 'pointer',
            fontWeight: '600',
            fontSize: '14px',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            if (!loading && inputValue.trim()) {
              e.target.style.background = '#15803d'
            }
          }}
          onMouseLeave={(e) => {
            if (!loading && inputValue.trim()) {
              e.target.style.background = '#16a34a'
            }
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}

export default AIAssistant
