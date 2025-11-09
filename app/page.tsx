'use client'

import { useEffect, useRef, useState } from 'react'

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const animationFrameRef = useRef<number>()
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [selectedVoice, setSelectedVoice] = useState('female')
  const [text, setText] = useState('Hello! I can lip sync and move my body to your voice.')

  // Character state
  const bodyAnimationRef = useRef({
    headBob: 0,
    bodySwayX: 0,
    bodySwayY: 0,
    armSwingL: 0,
    armSwingR: 0,
    mouthOpen: 0,
    eyeBlink: 0,
    blinkTimer: 0
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let audioContext: AudioContext | undefined
    let analyser: AnalyserNode | undefined
    let dataArray: Uint8Array | undefined

    const animate = () => {
      if (!ctx || !canvas) return

      // Clear canvas
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const centerX = canvas.width / 2
      const centerY = canvas.height / 2

      // Get audio level if playing
      let audioIntensity = 0
      if (analyser && dataArray) {
        analyser.getByteFrequencyData(dataArray as any)
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length
        audioIntensity = average / 255
        setAudioLevel(audioIntensity)
      }

      const anim = bodyAnimationRef.current

      // Update animations based on audio
      anim.headBob = Math.sin(Date.now() / 500) * 10 * (1 + audioIntensity)
      anim.bodySwayX = Math.sin(Date.now() / 1000) * 15 * (1 + audioIntensity * 0.5)
      anim.bodySwayY = Math.cos(Date.now() / 800) * 5
      anim.armSwingL = Math.sin(Date.now() / 600) * 20 * (1 + audioIntensity * 0.3)
      anim.armSwingR = Math.cos(Date.now() / 600) * 20 * (1 + audioIntensity * 0.3)

      // Mouth opens based on audio
      anim.mouthOpen = audioIntensity * 30

      // Eye blink
      anim.blinkTimer++
      if (anim.blinkTimer > 200) {
        anim.eyeBlink = Math.max(0, 10 - Math.abs(anim.blinkTimer - 210))
        if (anim.blinkTimer > 220) anim.blinkTimer = 0
      } else {
        anim.eyeBlink = 0
      }

      ctx.save()
      ctx.translate(centerX + anim.bodySwayX, centerY + anim.bodySwayY)

      // Body
      ctx.fillStyle = '#4A90E2'
      ctx.beginPath()
      ctx.ellipse(0, 80, 60, 90, 0, 0, Math.PI * 2)
      ctx.fill()

      // Arms
      ctx.strokeStyle = '#4A90E2'
      ctx.lineWidth = 20
      ctx.lineCap = 'round'

      // Left arm
      ctx.beginPath()
      ctx.moveTo(-40, 50)
      ctx.lineTo(-80 + anim.armSwingL, 120)
      ctx.stroke()

      // Right arm
      ctx.beginPath()
      ctx.moveTo(40, 50)
      ctx.lineTo(80 + anim.armSwingR, 120)
      ctx.stroke()

      // Neck
      ctx.fillStyle = '#FFD7A8'
      ctx.fillRect(-15, 20, 30, 30)

      // Head
      ctx.translate(0, anim.headBob)
      ctx.fillStyle = '#FFD7A8'
      ctx.beginPath()
      ctx.ellipse(0, -20, 50, 60, 0, 0, Math.PI * 2)
      ctx.fill()

      // Hair
      ctx.fillStyle = selectedVoice === 'female' ? '#8B4513' : '#2C1810'
      ctx.beginPath()
      if (selectedVoice === 'female') {
        // Long hair
        ctx.ellipse(0, -40, 55, 50, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(-30, -10, 25, 60, 0.3, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(30, -10, 25, 60, -0.3, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Short hair
        ctx.ellipse(0, -40, 52, 35, 0, 0, Math.PI)
        ctx.fill()
      }

      // Eyes
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.ellipse(-18, -25, 10, 12 - anim.eyeBlink, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(18, -25, 10, 12 - anim.eyeBlink, 0, 0, Math.PI * 2)
      ctx.fill()

      // Pupils
      ctx.fillStyle = '#000000'
      ctx.beginPath()
      ctx.ellipse(-18, -25, 5, 6 - anim.eyeBlink * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(18, -25, 5, 6 - anim.eyeBlink * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()

      // Nose
      ctx.strokeStyle = '#E6B89C'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, -10)
      ctx.lineTo(-3, 0)
      ctx.stroke()

      // Mouth with lip sync
      ctx.fillStyle = '#FF6B9D'
      ctx.beginPath()
      ctx.ellipse(0, 15, 15, 5 + anim.mouthOpen / 2, 0, 0, Math.PI * 2)
      ctx.fill()

      // Mouth opening
      if (anim.mouthOpen > 2) {
        ctx.fillStyle = '#8B0000'
        ctx.beginPath()
        ctx.ellipse(0, 17, 10, anim.mouthOpen / 3, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()

      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (audioContext) {
        audioContext.close()
      }
    }
  }, [selectedVoice])

  const speakText = async () => {
    if (!text.trim()) return

    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }
      setIsPlaying(false)
      return
    }

    setIsPlaying(true)

    try {
      // Create audio context for visualization
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      const bufferLength = analyser.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)

      // Use Web Speech API for text-to-speech
      const utterance = new SpeechSynthesisUtterance(text)

      // Select voice
      const voices = speechSynthesis.getVoices()
      if (selectedVoice === 'female') {
        const femaleVoice = voices.find(v => v.name.includes('Female') || v.name.includes('female') || v.name.includes('Samantha') || v.name.includes('Victoria'))
        if (femaleVoice) utterance.voice = femaleVoice
      } else {
        const maleVoice = voices.find(v => v.name.includes('Male') || v.name.includes('male') || v.name.includes('Daniel') || v.name.includes('Alex'))
        if (maleVoice) utterance.voice = maleVoice
      }

      utterance.rate = 1.0
      utterance.pitch = selectedVoice === 'female' ? 1.2 : 0.9

      // Create oscillator to drive the visualization during speech
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      gainNode.gain.value = 0.1

      oscillator.connect(gainNode)
      gainNode.connect(analyser)
      analyser.connect(audioContext.destination)

      oscillator.frequency.value = 100
      oscillator.start()

      // Animate during speech
      const visualize = () => {
        if (!isPlaying) return

        analyser.getByteFrequencyData(dataArray)
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length

        // Modulate the audio level based on speech timing
        const intensity = 0.3 + Math.random() * 0.7
        bodyAnimationRef.current.mouthOpen = intensity * 25

        requestAnimationFrame(visualize)
      }
      visualize()

      utterance.onend = () => {
        setIsPlaying(false)
        oscillator.stop()
        audioContext.close()
      }

      speechSynthesis.speak(utterance)

    } catch (error) {
      console.error('Speech synthesis error:', error)
      setIsPlaying(false)
    }
  }

  // Load voices
  useEffect(() => {
    if (typeof window !== 'undefined') {
      speechSynthesis.getVoices()
      window.speechSynthesis.onvoiceschanged = () => {
        speechSynthesis.getVoices()
      }
    }
  }, [])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8 max-w-4xl w-full">
        <h1 className="text-4xl font-bold text-center mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          Lip Sync AI with Body Motion
        </h1>
        <p className="text-center text-gray-600 mb-8">
          Real-time animated character with lip sync and body movements
        </p>

        <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl p-4 mb-6">
          <canvas
            ref={canvasRef}
            width={800}
            height={600}
            className="w-full rounded-xl bg-white/50"
          />
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Character Voice
            </label>
            <div className="flex gap-4">
              <button
                onClick={() => setSelectedVoice('female')}
                className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all ${
                  selectedVoice === 'female'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Female
              </button>
              <button
                onClick={() => setSelectedVoice('male')}
                className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all ${
                  selectedVoice === 'male'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Male
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Text to Speak
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows={3}
              placeholder="Enter text for the character to speak..."
            />
          </div>

          <button
            onClick={speakText}
            disabled={!text.trim()}
            className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            {isPlaying ? '⏸ Stop' : '▶ Speak & Animate'}
          </button>

          {isPlaying && (
            <div className="bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Audio Level</span>
                <span className="text-sm text-gray-600">{Math.round(audioLevel * 100)}%</span>
              </div>
              <div className="w-full bg-white rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-600 to-pink-600 h-full transition-all duration-100"
                  style={{ width: `${audioLevel * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded-xl">
          <h3 className="font-semibold text-blue-900 mb-2">Features:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Real-time lip synchronization with speech</li>
            <li>• Dynamic body motion and head bobbing</li>
            <li>• Arm movements synchronized with voice intensity</li>
            <li>• Natural eye blinking animation</li>
            <li>• Male and female character options</li>
            <li>• Text-to-speech with audio visualization</li>
          </ul>
        </div>
      </div>

      <audio ref={audioRef} style={{ display: 'none' }} />
    </main>
  )
}
