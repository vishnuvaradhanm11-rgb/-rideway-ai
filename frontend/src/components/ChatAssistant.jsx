import React, { useState, useEffect, useRef } from 'react'
import { sendChatMessage } from '../api/axios'
import './ChatAssistant.css'

const ChatAssistant = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm RideWay AI. You can ask me to find rides, book a ride, or tell me where you want to go. Try: 'Find rides from Coimbatore to Chennai'",
      intent: null,
      action: null,
      data: null
    }
  ])
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(() => String(Date.now()))
  const [conversationHistory, setConversationHistory] = useState([])
  const messagesEndRef = useRef(null)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (inputText.trim() === '' || loading) return

    const userMsg = inputText.trim()
    setMessages((prev) => [...prev, { role: 'user', content: userMsg, intent: null, action: null, data: null }])

    const updatedHistory = [...conversationHistory, { role: 'user', content: userMsg }]
    setConversationHistory(updatedHistory)
    setInputText('')
    setLoading(true)

    try {
      const response = await sendChatMessage(userMsg, updatedHistory, sessionId)
      const assistantMsg = {
        role: 'assistant',
        content: response.reply,
        intent: response.intent,
        action: response.action,
        data: response.data
      }
      setMessages((prev) => [...prev, assistantMsg])
      setConversationHistory((prev) => [...prev, { role: 'assistant', content: response.reply }])
    } catch (error) {
      const errorMsg = {
        role: 'assistant',
        content: "Sorry, I couldn't connect. Please check if the backend is running.",
        intent: 'ERROR',
        action: null,
        data: null
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Voice input not supported in this browser. Try Chrome.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.onresult = (e) => {
      setInputText(e.results[0][0].transcript)
    }
    recognition.onerror = () => {
      alert('Voice recognition failed')
    }
    recognition.start()
  }

  const getIntentColor = (intent) => {
    const colorMap = {
      BOOK_RIDE: '#16a34a',
      LIST_RIDES: '#2563eb',
      ESCALATE: '#ef4444',
      UNCLEAR: '#6b7280',
      ERROR: '#ef4444'
    }
    return colorMap[intent] || '#6b7280'
  }

  return (
    <div className="chat-assistant">
      {/* Header */}
      <div className="chat-header">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="7" width="18" height="10" rx="2"/>
            <path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/>
            <circle cx="9" cy="12" r="1"/>
            <circle cx="15" cy="12" r="1"/>
            <path d="M8 16h8"/>
          </svg>
          RideWay AI Assistant
        </span>
        <small>Powered by Groq LLaMA3</small>
      </div>

      {/* Messages Area */}
      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message-wrapper message-${msg.role}`}>
            <div className={`message message-${msg.role}`}>
              <p>{msg.content}</p>
              {msg.intent && (
                <div
                  className="intent-badge"
                  style={{ backgroundColor: getIntentColor(msg.intent) }}
                >
                  {msg.intent}
                </div>
              )}
              {msg.action === 'BOOKING_CONFIRMED' && msg.data?.booking_id && (
                <div className="booking-confirmed">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 6L9 17l-5-5"/>
                    </svg>
                    Booking Confirmed! ID: {msg.data.booking_id}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message-wrapper message-assistant">
            <div className="message message-assistant loading">
              <span className="dot">.</span>
              <span className="dot">.</span>
              <span className="dot">.</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="chat-input-area">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows="1"
          placeholder="Type a message..."
          disabled={loading}
        />
        <button className="voice-btn" onClick={startVoice} disabled={loading} title="Voice input">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="2" width="6" height="12" rx="3"/>
            <path d="M5 10v2a7 7 0 0 0 14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="22"/>
            <line x1="8" y1="22" x2="16" y2="22"/>
          </svg>
        </button>
        <button
          className="send-btn"
          onClick={sendMessage}
          disabled={loading || inputText.trim() === ''}
        >
          Send
        </button>
      </div>
    </div>
  )
}

export default ChatAssistant
