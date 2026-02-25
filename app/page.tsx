'use client'

import { useState, useRef } from 'react'

type GenerationStatus = 'idle' | 'generating' | 'polling' | 'success' | 'error'

interface Track {
  id: string
  title: string
  audio_url: string
  image_url?: string
  duration?: number
  tags?: string
}

const STYLE_PRESETS = [
  { name: 'Cinematic Epic', prompt: 'epic cinematic orchestral, dramatic, emotional, film score' },
  { name: 'Upbeat Corporate', prompt: 'upbeat corporate, motivational, positive, inspiring, acoustic guitar' },
  { name: 'Chill Lo-Fi', prompt: 'lo-fi chill hop, relaxing, mellow, jazzy beats, vinyl crackle' },
  { name: 'Dramatic Documentary', prompt: 'documentary score, tension building, mysterious, atmospheric' },
  { name: 'Happy Podcast', prompt: 'podcast intro music, friendly, upbeat, modern, clean' },
  { name: 'Emotional Piano', prompt: 'emotional piano, heartfelt, gentle, reflective, ambient' },
  { name: 'Tech/Innovation', prompt: 'electronic, futuristic, technology, innovation, synth' },
  { name: 'Nature/Wellness', prompt: 'nature sounds, peaceful, meditation, acoustic, gentle' },
]

// Using Udio via PiAPI - no model selection needed

export default function Home() {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('')
  const [title, setTitle] = useState('')
  // Using Udio via PiAPI
  const [instrumental, setInstrumental] = useState(true)
  const [status, setStatus] = useState<GenerationStatus>('idle')
  const [statusMessage, setStatusMessage] = useState('')
  const [tracks, setTracks] = useState<Track[]>([])
  const [error, setError] = useState('')
  const [scriptMode, setScriptMode] = useState(false)
  const [script, setScript] = useState('')
  const audioRef = useRef<HTMLAudioElement>(null)

  const analyzeScript = async () => {
    if (!script.trim()) return
    
    setStatusMessage('Analyzing script mood and tone...')
    
    // Simple keyword-based mood detection
    const scriptLower = script.toLowerCase()
    let detectedMood = ''
    let suggestedStyle = ''
    
    if (scriptLower.includes('dramatic') || scriptLower.includes('intense') || scriptLower.includes('conflict')) {
      detectedMood = 'Dramatic/Intense'
      suggestedStyle = 'dramatic orchestral, tension, cinematic, emotional swells'
    } else if (scriptLower.includes('happy') || scriptLower.includes('joy') || scriptLower.includes('celebrate')) {
      detectedMood = 'Happy/Celebratory'
      suggestedStyle = 'upbeat, joyful, celebratory, bright, energetic'
    } else if (scriptLower.includes('sad') || scriptLower.includes('loss') || scriptLower.includes('grief')) {
      detectedMood = 'Sad/Melancholic'
      suggestedStyle = 'melancholic, emotional piano, somber, reflective, gentle strings'
    } else if (scriptLower.includes('mystery') || scriptLower.includes('secret') || scriptLower.includes('discover')) {
      detectedMood = 'Mysterious'
      suggestedStyle = 'mysterious, ambient, suspenseful, atmospheric, subtle tension'
    } else if (scriptLower.includes('nature') || scriptLower.includes('peaceful') || scriptLower.includes('calm')) {
      detectedMood = 'Peaceful/Nature'
      suggestedStyle = 'peaceful, nature ambient, gentle, acoustic, serene'
    } else if (scriptLower.includes('tech') || scriptLower.includes('future') || scriptLower.includes('innovation')) {
      detectedMood = 'Tech/Futuristic'
      suggestedStyle = 'electronic, futuristic, synth, modern, innovative'
    } else if (scriptLower.includes('history') || scriptLower.includes('ancient') || scriptLower.includes('war')) {
      detectedMood = 'Historical/Epic'
      suggestedStyle = 'epic orchestral, historical, grand, cinematic, powerful'
    } else {
      detectedMood = 'Neutral/Documentary'
      suggestedStyle = 'documentary score, neutral, informative, subtle, background music'
    }
    
    setPrompt(`Background music for: ${detectedMood}. Style: ${suggestedStyle}`)
    setStyle(suggestedStyle)
    setStatusMessage(`Detected mood: ${detectedMood}`)
  }

  const applyPreset = (preset: typeof STYLE_PRESETS[0]) => {
    setPrompt(preset.prompt)
    setStyle(preset.prompt)
    setTitle('')
  }

  const generateMusic = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt or select a style preset')
      return
    }

    setStatus('generating')
    setStatusMessage('Submitting generation request...')
    setError('')
    setTracks([])

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          style: style || prompt,
          title: title || 'Generated Track',
          instrumental,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Generation failed')
      }

      const taskId = data.taskId
      setStatus('polling')
      setStatusMessage('Music is being generated... This may take 1-3 minutes.')

      // Poll for completion
      let attempts = 0
      const maxAttempts = 60 // 5 minutes max

      while (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000))
        
        const statusRes = await fetch(`/api/status?taskId=${taskId}`)
        const statusData = await statusRes.json()

        if (statusData.status === 'SUCCESS') {
          setTracks(statusData.tracks || [])
          setStatus('success')
          setStatusMessage('Music generated successfully!')
          return
        } else if (statusData.status === 'FAILED') {
          throw new Error(statusData.error || 'Generation failed')
        }

        attempts++
        setStatusMessage(`Generating... (${Math.floor(attempts * 5 / 60)}:${(attempts * 5 % 60).toString().padStart(2, '0')} elapsed)`)
      }

      throw new Error('Generation timed out')
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            🎵 IPAI Music Generator
          </h1>
          <p className="text-gray-400">Generate AI music tracks from prompts or scripts</p>
        </div>

        {/* Mode Toggle */}
        <div className="glass rounded-xl p-4 mb-6">
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => setScriptMode(false)}
              className={`px-6 py-2 rounded-lg transition ${!scriptMode ? 'bg-indigo-600' : 'bg-gray-700 hover:bg-gray-600'}`}
            >
              📝 Prompt Mode
            </button>
            <button
              onClick={() => setScriptMode(true)}
              className={`px-6 py-2 rounded-lg transition ${scriptMode ? 'bg-indigo-600' : 'bg-gray-700 hover:bg-gray-600'}`}
            >
              📄 Script Mode
            </button>
          </div>
        </div>

        {/* Script Mode */}
        {scriptMode && (
          <div className="glass rounded-xl p-6 mb-6">
            <h2 className="text-lg font-semibold mb-3">Paste Your Script</h2>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Paste your video script here. The tool will analyze the mood and suggest appropriate background music..."
              className="w-full h-40 bg-gray-900/50 rounded-lg p-4 text-white placeholder-gray-500 border border-gray-700 focus:border-indigo-500 focus:outline-none resize-none"
            />
            <button
              onClick={analyzeScript}
              disabled={!script.trim()}
              className="mt-3 px-6 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-600 rounded-lg transition"
            >
              🔍 Analyze Script & Generate Prompt
            </button>
          </div>
        )}

        {/* Style Presets */}
        <div className="glass rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-3">Quick Presets</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STYLE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => applyPreset(preset)}
                className="px-4 py-2 bg-gray-700/50 hover:bg-indigo-600/50 rounded-lg text-sm transition"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Main Form */}
        <div className="glass rounded-xl p-6 mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Prompt / Description</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the music you want... e.g., 'upbeat electronic dance track with synth leads'"
                className="w-full h-24 bg-gray-900/50 rounded-lg p-4 text-white placeholder-gray-500 border border-gray-700 focus:border-indigo-500 focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Track Title (optional)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="My Track"
                  className="w-full bg-gray-900/50 rounded-lg p-3 border border-gray-700 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Type</label>
                <div className="flex gap-4 mt-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={instrumental}
                      onChange={() => setInstrumental(true)}
                      className="text-indigo-600"
                    />
                    <span>Instrumental</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={!instrumental}
                      onChange={() => setInstrumental(false)}
                      className="text-indigo-600"
                    />
                    <span>With Vocals</span>
                  </label>
                </div>
              </div>
            </div>

            <button
              onClick={generateMusic}
              disabled={status === 'generating' || status === 'polling'}
              className={`w-full py-4 rounded-lg font-semibold text-lg transition ${
                status === 'generating' || status === 'polling'
                  ? 'bg-indigo-800 generating cursor-wait'
                  : 'bg-indigo-600 hover:bg-indigo-500'
              }`}
            >
              {status === 'generating' || status === 'polling' ? (
                <span className="flex items-center justify-center gap-3">
                  <div className="audio-wave">
                    <span></span><span></span><span></span><span></span><span></span>
                  </div>
                  Generating...
                </span>
              ) : (
                '🎵 Generate Music'
              )}
            </button>
          </div>
        </div>

        {/* Status */}
        {statusMessage && (
          <div className="glass rounded-xl p-4 mb-6 text-center">
            <p className="text-gray-300">{statusMessage}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded-xl p-4 mb-6">
            <p className="text-red-300">❌ {error}</p>
          </div>
        )}

        {/* Results */}
        {tracks.length > 0 && (
          <div className="glass rounded-xl p-6">
            <h2 className="text-xl font-semibold mb-4">🎧 Generated Tracks</h2>
            <div className="space-y-4">
              {tracks.map((track) => (
                <div key={track.id} className="bg-gray-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-4">
                    {track.image_url && (
                      <img
                        src={track.image_url}
                        alt={track.title}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                    )}
                    <div className="flex-1">
                      <h3 className="font-semibold">{track.title}</h3>
                      {track.tags && <p className="text-sm text-gray-400">{track.tags}</p>}
                      {track.duration && (
                        <p className="text-sm text-gray-500">
                          Duration: {Math.floor(track.duration / 60)}:{(Math.floor(track.duration) % 60).toString().padStart(2, '0')}
                        </p>
                      )}
                    </div>
                    <a
                      href={track.audio_url}
                      download
                      className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg transition"
                    >
                      ⬇️ Download
                    </a>
                  </div>
                  <audio
                    ref={audioRef}
                    controls
                    src={track.audio_url}
                    className="w-full mt-3"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 text-sm">
          <p>Powered by Udio AI • Built for IPAI Content Team</p>
        </div>
      </div>
    </main>
  )
}
