import { useState, useEffect, useRef } from 'react'
import { formatBookingTime } from '../../utils/timeUtils'
import { sendChatMessage, getPassengerContext } from '../../api/axios'

const VoiceAssistant = () => {
  const recognitionRef = useRef(null)
  const manualStopRef = useRef(false)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [transcriptTime, setTranscriptTime] = useState('')
  const [reply, setReply] = useState('')
  const [replyTime, setReplyTime] = useState('')
  const [loading, setLoading] = useState(false)
  const [browserVoiceSupported, setBrowserVoiceSupported] = useState(false)
  const [ttsSupported, setTtsSupported] = useState(false)
  const [textInput, setTextInput] = useState('')

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const voiceSupported = typeof SpeechRecognition !== 'undefined'
    const ttsOk = typeof window.speechSynthesis !== 'undefined'

    setBrowserVoiceSupported(voiceSupported)
    setTtsSupported(ttsOk)
  }, [])

  const getUserId = () => localStorage.getItem('rideway_user_id') || ''

  const sendToBackend = async (text) => {
    if (!text || !text.trim()) return
    setTranscript(text)
    setTranscriptTime(new Date().toISOString())
    setLoading(true)
    setReply('')

    try {
      // Use axios instance via sendChatMessage which handles auth and base URL
      const replyData = await sendChatMessage(text.trim(), [], 'voice-assistant')
      const replyText = replyData?.reply || 'I could not process that request.'
      setReply(replyText)
      setReplyTime(new Date().toISOString())

      // Text-to-speech: ensure voices are loaded before speaking
      if (ttsSupported && replyText && window.speechSynthesis) {
        window.speechSynthesis.cancel()
        
        const speakText = () => {
          const utterance = new SpeechSynthesisUtterance(replyText)
          utterance.lang = 'en-IN'
          utterance.rate = 0.9
          window.speechSynthesis.speak(utterance)
        }

        // Check if voices are already loaded
        if (window.speechSynthesis.getVoices().length === 0) {
          // Voices not loaded yet, wait for voiceschanged event
          const voicesLoadedHandler = () => {
            speakText()
            window.speechSynthesis.removeEventListener('voiceschanged', voicesLoadedHandler)
          }
          window.speechSynthesis.addEventListener('voiceschanged', voicesLoadedHandler)
        } else {
          // Voices already loaded, speak immediately
          speakText()
        }
      }
    } catch (err) {
      const errorMsg = err?.message || 'Connection error. Please try again.'
      setReply(String(errorMsg))
      setReplyTime(new Date().toISOString())
      console.error('Voice assistant error:', err)
    } finally {
      setLoading(false)
    }
  }

  const startListening = () => {
    if (!browserVoiceSupported) return

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore previous recognition cleanup errors
      }
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false        // CRITICAL: stops after one utterance
    recognition.interimResults = false    // Only fires when speech is complete
    recognition.lang = 'en-IN'

    recognition.onstart = () => {
      manualStopRef.current = false
      recognitionRef.current = recognition
      setIsListening(true)
    }

    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
    }

    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript
      setTextInput(text)
      sendToBackend(text)          // auto-send immediately on result
    }

    recognition.onspeechend = () => {
      recognition.stop()           // explicitly stop when speech ends
      setIsListening(false)
    }

    recognition.onerror = (e) => {
      setIsListening(false)
      setReply('Could not hear clearly. Please try again.')
    }

    manualStopRef.current = false
    recognitionRef.current = recognition
    recognition.start()
  }

  const stopListening = () => {
    if (!browserVoiceSupported) return
    if (recognitionRef.current) {
      manualStopRef.current = true
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null
    }
    setIsListening(false)
  }

  const containerStyle = {
    maxWidth: '700px',
    margin: '0 auto',
    padding: '24px',
    fontFamily: "'Inter', -apple-system, sans-serif",
    fontSize: '14px',
    color: '#374151',
    lineHeight: 1.6,
  }

  const headerStyle = {
    textAlign: 'center',
    marginBottom: '24px',
  }

  const titleStyle = {
    fontSize: '20px',
    fontWeight: '700',
    color: '#111827',
    marginBottom: '8px',
    fontFamily: "'Poppins', -apple-system, sans-serif",
  }

  const subtitleStyle = {
    fontSize: '14px',
    color: '#64748b',
  }

  const statusRowStyle = {
    display: 'flex',
    justifyContent: 'center',
    gap: '1.5rem',
    marginBottom: '1.5rem',
    color: '#64748b',
    fontSize: '12px',
  }

  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
  }

  const badgeDotStyle = (color) => ({
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: color,
  })

  const micContainerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '14px',
    marginBottom: '12px',
  }

  const micButtonWrapperStyle = {
    position: 'relative',
    width: '72px',
    height: '72px',
  }

  const micButtonStyle = {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    border: isListening ? '1.5px solid #16a34a' : '1.5px solid #cbd5e1',
    background: 'white',
    cursor: browserVoiceSupported ? 'pointer' : 'not-allowed',
    color: isListening ? '#16a34a' : '#2563eb',
    fontSize: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 12px 24px rgba(15, 23, 42, 0.08)',
    opacity: browserVoiceSupported ? 1 : 0.45,
    transition: 'border-color 0.2s ease, color 0.2s ease, transform 0.2s ease',
  }

  const rippleRingStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    transform: 'translate(-50%, -50%)',
    border: '2px solid rgba(22, 163, 74, 0.25)',
    animation: 'ripple 1.4s infinite ease-out',
  }

  const rippleRingSecondaryStyle = {
    ...rippleRingStyle,
    borderColor: 'rgba(22, 163, 74, 0.15)',
    animationDelay: '0.7s',
  }

  const textRowStyle = {
    display: 'flex',
    gap: '10px',
    marginBottom: '4px',
  }

  const userMessageStyle = {
    alignSelf: 'flex-end',
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    borderRadius: '18px 18px 4px 18px',
    padding: '14px 18px',
    fontSize: '14px',
    lineHeight: '1.6',
    marginTop: '16px',
    maxWidth: '88%',
    boxShadow: '0 4px 18px rgba(15, 23, 42, 0.08)',
  }

  const timestampStyle = {
    marginTop: '8px',
    fontSize: '12px',
    color: '#94a3b8',
  }

  const replyBoxStyle = {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '20px',
    padding: '16px 18px',
    fontSize: '14px',
    color: '#0f172a',
    lineHeight: '1.6',
    marginTop: '18px',
    maxWidth: '88%',
    boxShadow: '0 4px 18px rgba(15, 23, 42, 0.06)',
  }

  const replyAvatarStyle = {
    width: '40px',
    minWidth: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#e2e8f0',
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: '14px',
  }

  const replyContentStyle = {
    flex: 1,
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <h1 style={titleStyle}>Voice Assistant</h1>
        <p style={subtitleStyle}>Speak or type to get ride help instantly</p>
      </div>

      <style>{`
        @keyframes ripple {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
          100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0; }
        }
      `}</style>

      <div style={micContainerStyle}>
        <div style={micButtonWrapperStyle}>
          {isListening && <span style={rippleRingStyle} />}
          {isListening && <span style={rippleRingSecondaryStyle} />}
          <button
            style={micButtonStyle}
            onClick={isListening ? stopListening : startListening}
            disabled={!browserVoiceSupported}
          >
            {isListening ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="6" y="4" width="4" height="16"/>
                <rect x="14" y="4" width="4" height="16"/>
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v1a7 7 0 0 1-14 0v-1"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
              </svg>
            )}
          </button>
        </div>
        <div style={{ fontSize: '13px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          {loading ? 'Processing response' : isListening ? 'Listening for your request' : 'Tap the microphone to start'}
        </div>
      </div>

      <div style={textRowStyle}>
        <input
          type="text"
          placeholder="Ask about rides, bookings, or your trip..."
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendToBackend(textInput)}
          style={{
            flex: 1,
            padding: '14px 18px',
            border: '1.5px solid #e2e8f0',
            borderRadius: '14px',
            fontSize: '15px',
            background: '#f8fafc',
            color: '#0f172a'
          }}
        />
        <button
          onClick={() => sendToBackend(textInput)}
          style={{
            padding: '14px 18px',
            background: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '14px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            minWidth: '96px'
          }}
          disabled={loading}
        >
          Send
        </button>
      </div>

      {transcript && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <div style={userMessageStyle}>{transcript}</div>
          {transcriptTime && <div style={timestampStyle}>{formatBookingTime(transcriptTime)}</div>}
        </div>
      )}

      {reply && (
        <div style={replyBoxStyle}>
          <div style={replyAvatarStyle}>RA</div>
          <div style={replyContentStyle}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
              RideWay AI
            </div>
            <div style={{ whiteSpace: 'pre-wrap' }}>
              {typeof reply === 'string' ? reply : JSON.stringify(reply)}
            </div>
            {replyTime && <div style={timestampStyle}>{formatBookingTime(replyTime)}</div>}
          </div>
        </div>
      )}

      <div style={statusRowStyle}>
        <span style={badgeStyle}>
          <span style={badgeDotStyle(browserVoiceSupported ? '#16a34a' : '#f97316')} />
          {browserVoiceSupported ? 'Voice input ready' : 'Use Chrome/Edge for speech'}
        </span>
        <span style={badgeStyle}>
          <span style={badgeDotStyle('#0ea5e9')} />
          Groq assistant active
        </span>
        <span style={badgeStyle}>
          <span style={badgeDotStyle(ttsSupported ? '#16a34a' : '#f97316')} />
          Text-to-speech {ttsSupported ? 'enabled' : 'unavailable'}
        </span>
      </div>
    </div>
  )
}

export default VoiceAssistant
