import os
import tempfile
import uuid
import logging
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy.orm import Session
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Ride
from services.ai_service import process_booking_intent
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# Lazy-load Whisper (speech-to-text)
try:
    import whisper
    WHISPER_AVAILABLE = True
except ImportError:
    WHISPER_AVAILABLE = False
    logger.warning("Whisper not available. Install: pip install openai-whisper")

# Lazy-load gTTS (text-to-speech)
try:
    from gtts import gTTS
    TTS_AVAILABLE = True
except ImportError:
    TTS_AVAILABLE = False
    logger.warning("gTTS not available. Install: pip install gtts")

router = APIRouter(prefix="/voice", tags=["Voice"])

# Pydantic models for request bodies
class TextToSpeechRequest(BaseModel):
    text: str

# Lazy-load whisper model
_whisper_model = None


def get_whisper_model():
    """Load and cache the Whisper model (first call only)."""
    global _whisper_model
    if _whisper_model is None:
        if not WHISPER_AVAILABLE:
            raise RuntimeError("Whisper not available")
        _whisper_model = whisper.load_model("base")
        logger.info("Loaded Whisper model")
    return _whisper_model


@router.post("/process")
def process_voice(audio_file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Process voice input through STT → LLM → TTS pipeline.
    
    Accepts: Audio file (WAV, MP3, etc.)
    Returns: 
    - If TTS available: MP3 audio file with transcript and reply headers
    - If TTS unavailable: JSON with transcript, reply, and audio_available=False
    """
    tmp_path = None
    audio_path = None
    
    try:
        # Check Whisper availability
        if not WHISPER_AVAILABLE:
            raise HTTPException(
                status_code=503,
                detail="Voice processing not available. Install openai-whisper."
            )
        
        # Save uploaded file to temp location
        tmp_path = f"/tmp/{uuid.uuid4()}.wav"
        with open(tmp_path, "wb") as f:
            f.write(audio_file.file.read())
        logger.info(f"Saved uploaded audio to {tmp_path}")
        
        # Transcribe audio using Whisper
        model = get_whisper_model()
        result = model.transcribe(tmp_path)
        transcript = result["text"]
        logger.info(f"Transcribed: {transcript}")
        
        # Get all available rides for AI context
        available_rides = db.query(Ride).filter(Ride.available_seats > 0).all()
        rides_list = [
            {
                "id": r.id,
                "pickup": r.pickup,
                "dropoff": r.dropoff,
                "available_seats": r.available_seats,
                "fare_estimate": r.fare_estimate,
                "departure_time": r.departure_time
            }
            for r in available_rides
        ]
        
        # Process through AI pipeline
        ai_result = process_booking_intent(transcript, [], rides_list)
        reply = ai_result["reply"]
        logger.info(f"AI reply: {reply}")
        
        # Generate audio response if TTS available
        if TTS_AVAILABLE:
            try:
                tts = gTTS(text=reply, lang="en")
                audio_path = f"/tmp/{uuid.uuid4()}.mp3"
                tts.save(audio_path)
                logger.info(f"Generated TTS audio: {audio_path}")
                
                return FileResponse(
                    audio_path,
                    media_type="audio/mpeg",
                    headers={
                        "X-Transcript": transcript,
                        "X-Reply": reply
                    }
                )
            except Exception as e:
                logger.error(f"TTS generation failed: {e}. Returning JSON response.")
                return JSONResponse({
                    "transcript": transcript,
                    "reply": reply,
                    "audio_available": False
                })
        else:
            # TTS not available, return JSON
            return JSONResponse({
                "transcript": transcript,
                "reply": reply,
                "audio_available": False
            })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in voice processing: {e}")
        raise HTTPException(status_code=500, detail="Voice processing error")
    
    finally:
        # Clean up temporary files
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
                logger.info(f"Cleaned up temp file: {tmp_path}")
            except Exception as e:
                logger.warning(f"Failed to remove temp file {tmp_path}: {e}")
        
        if audio_path and os.path.exists(audio_path):
            try:
                os.remove(audio_path)
                logger.info(f"Cleaned up audio file: {audio_path}")
            except Exception as e:
                logger.warning(f"Failed to remove audio file {audio_path}: {e}")


@router.post("/text-to-speech")
def text_to_speech(request: TextToSpeechRequest):
    """
    Convert text to speech audio file.
    
    Accepts: {"text": str}
    Returns: MP3 audio file or JSON with audio_available=False
    
    This is used by frontend to speak assistant responses aloud.
    """
    audio_path = None
    
    try:
        text = request.text
        if not text or len(text) == 0:
            raise ValueError("Text cannot be empty")
        
        if not TTS_AVAILABLE:
            logger.warning("gTTS not available for text-to-speech")
            return JSONResponse({
                "audio_available": False,
                "message": "Text-to-speech not available. Install: pip install gtts"
            })
        
        # Generate audio
        tts = gTTS(text=text, lang="en")
        audio_path = f"/tmp/{uuid.uuid4()}.mp3"
        tts.save(audio_path)
        logger.info(f"Generated TTS audio for text: {text[:50]}...")
        
        return FileResponse(
            audio_path,
            media_type="audio/mpeg",
            headers={"X-Text": text}
        )
    
    except ValueError as e:
        logger.error(f"Invalid request: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error in text-to-speech: {e}")
        raise HTTPException(status_code=500, detail="Text-to-speech conversion failed")
    
    finally:
        # Note: FileResponse will clean up temp files after sending
        # But we should implement cleanup in the background
        if audio_path and os.path.exists(audio_path):
            try:
                os.remove(audio_path)
            except Exception as e:
                logger.warning(f"Failed to remove temp audio file: {e}")


@router.get("/status")
def get_voice_status():
    """
    Check availability of voice features.
    
    Returns:
    {
        "whisper_available": bool,
        "gtts_available": bool,
        "voice_enabled": bool
    }
    
    voice_enabled is True only if both Whisper and gTTS are available.
    """
    voice_enabled = WHISPER_AVAILABLE and TTS_AVAILABLE
    
    return {
        "whisper_available": WHISPER_AVAILABLE,
        "gtts_available": TTS_AVAILABLE,
        "voice_enabled": voice_enabled,
        "message": "Voice features are " + ("enabled" if voice_enabled else "partially available or disabled")
    }

