import { NextRequest, NextResponse } from 'next/server'

const PIAPI_URL = 'https://api.piapi.ai'

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.PIAPI_KEY
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured. Please set PIAPI_KEY environment variable.' },
        { status: 500 }
      )
    }

    const body = await request.json()
    const { prompt, style, title, instrumental } = body

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }

    // Generate music using PiAPI's Udio API (music-u)
    const response = await fetch(`${PIAPI_URL}/api/v1/task`, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'music-u',
        task_type: 'generate_music',
        input: {
          gpt_description_prompt: prompt,
          lyrics_type: instrumental ? 'instrumental' : 'generate',
          negative_tags: '',
          seed: -1,
        },
      }),
    })

    const data = await response.json()

    if (data.code !== 200) {
      console.error('PiAPI error:', data)
      return NextResponse.json(
        { error: data.message || 'Failed to start generation' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      taskId: data.data.task_id,
      status: 'PENDING',
    })
  } catch (error) {
    console.error('Generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate music' },
      { status: 500 }
    )
  }
}
