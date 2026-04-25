/**
 * Test script to verify VoiceAssistant.jsx fixes
 * 
 * This script checks:
 * 1. sendChatMessage is imported and used instead of fetch
 * 2. TTS voice loading check is implemented
 * 3. Rate is set to 0.9 and lang is set to en-IN
 */

const fs = require('fs');
const path = require('path');

const voiceAssistantPath = path.join(__dirname, 'src/components/passenger/VoiceAssistant.jsx');
const content = fs.readFileSync(voiceAssistantPath, 'utf8');

console.log('\n' + '='.repeat(80));
console.log('VOICEASSISTANT.JSX - FIXES VERIFICATION');
console.log('='.repeat(80));

let passedTests = 0;
let totalTests = 0;

// Test 1: Check sendChatMessage import
totalTests++;
if (content.includes("import { sendChatMessage, getPassengerContext } from '../../api/axios'")) {
  console.log('\n✅ TEST 1 PASSED: sendChatMessage and getPassengerContext are imported');
  passedTests++;
} else {
  console.log('\n❌ TEST 1 FAILED: sendChatMessage import not found');
}

// Test 2: Check that fetch to /api/ai/chat is removed
totalTests++;
if (!content.includes("fetch('http://localhost:8000/api/ai/chat'")) {
  console.log('✅ TEST 2 PASSED: Hardcoded fetch to /api/ai/chat is removed');
  passedTests++;
} else {
  console.log('❌ TEST 2 FAILED: Old fetch call still present');
}

// Test 3: Check that sendChatMessage is called
totalTests++;
if (content.includes('await sendChatMessage(text.trim(), [], \'voice-assistant\')')) {
  console.log('✅ TEST 3 PASSED: sendChatMessage is called with correct parameters');
  passedTests++;
} else {
  console.log('❌ TEST 3 FAILED: sendChatMessage call not found');
}

// Test 4: Check TTS voice loading check exists
totalTests++;
if (content.includes('window.speechSynthesis.getVoices().length === 0')) {
  console.log('✅ TEST 4 PASSED: Voice loading check is implemented');
  passedTests++;
} else {
  console.log('❌ TEST 4 FAILED: Voice loading check not found');
}

// Test 5: Check voiceschanged event listener
totalTests++;
if (content.includes("addEventListener('voiceschanged'")) {
  console.log('✅ TEST 5 PASSED: voiceschanged event listener is added');
  passedTests++;
} else {
  console.log('❌ TEST 5 FAILED: voiceschanged event listener not found');
}

// Test 6: Check rate is set to 0.9
totalTests++;
if (content.includes('utterance.rate = 0.9')) {
  console.log('✅ TEST 6 PASSED: Speech rate is set to 0.9');
  passedTests++;
} else {
  console.log('❌ TEST 6 FAILED: Speech rate not set to 0.9');
}

// Test 7: Check lang is set to en-IN
totalTests++;
if (content.includes("utterance.lang = 'en-IN'")) {
  console.log('✅ TEST 7 PASSED: Language is set to en-IN');
  passedTests++;
} else {
  console.log('❌ TEST 7 FAILED: Language not set to en-IN');
}

// Test 8: Check speechSynthesis.cancel is called
totalTests++;
if (content.includes('window.speechSynthesis.cancel()')) {
  console.log('✅ TEST 8 PASSED: Cancel previous utterance is called');
  passedTests++;
} else {
  console.log('❌ TEST 8 FAILED: speechSynthesis.cancel not found');
}

// Test 9: Check removeEventListener cleanup
totalTests++;
if (content.includes("removeEventListener('voiceschanged'")) {
  console.log('✅ TEST 9 PASSED: Event listener cleanup is implemented');
  passedTests++;
} else {
  console.log('❌ TEST 9 FAILED: Event listener cleanup not found');
}

// Test 10: Check that replyData.reply is used instead of data.reply
totalTests++;
if (content.includes('const replyData = await sendChatMessage') && content.includes('const replyText = replyData?.reply')) {
  console.log('✅ TEST 10 PASSED: replyData variable naming is correct');
  passedTests++;
} else {
  console.log('❌ TEST 10 FAILED: replyData variable naming issue');
}

console.log('\n' + '='.repeat(80));
console.log(`RESULTS: ${passedTests}/${totalTests} tests passed`);
console.log('='.repeat(80));

if (passedTests === totalTests) {
  console.log('\n🎉 ALL TESTS PASSED - FIXES ARE CORRECTLY IMPLEMENTED!');
  console.log('\nYou can now test the VoiceAssistant by:');
  console.log('1. Run: npm start (in frontend directory)');
  console.log('2. Navigate to the VoiceAssistant component');
  console.log('3. Type "hello" or click the voice button');
  console.log('4. Verify the response appears as text AND is spoken aloud');
  console.log('5. Check that all three indicators are green:');
  console.log('   - Voice input ready');
  console.log('   - Groq assistant active');
  console.log('   - Text-to-speech enabled');
  process.exit(0);
} else {
  console.log('\n❌ Some tests failed - please review the implementation');
  process.exit(1);
}
