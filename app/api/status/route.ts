import { NextRequest, NextResponse } from 'next/server'

const PIAPI_URL = 'https://api.piapi.ai'

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.PIAPI_KEY
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      )
    }

    const taskId = request.nextUrl.searchParams.get('taskId')
    
    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      )
    }

    const response = await fetch(
      `${PIAPI_URL}/api/v1/task/${taskId}`,
      {
        headers: {
          'X-API-Key': apiKey,
        },
      }
    )

    const data = await response.json()

    if (data.code !== 200) {
      return NextResponse.json(
        { error: data.message || 'Failed to get status' },
        { status: 500 }
      )
    }

    const taskData = data.data
    const status = taskData.status

    if (status === 'completed') {
      // Try multiple possible response structures from PiAPI
      let tracks: any[] = []
      
      // Structure 1: output.clips (object)
      if (taskData.output?.clips && typeof taskData.output.clips === 'object') {
        const clips = Object.values(taskData.output.clips)
        tracks = clips.map((clip: any) => ({
          id: clip.id || clip.clip_id || Math.random().toString(),
          title: clip.title || 'Generated Track',
          audio_url: clip.audio_url,
          image_url: clip.image_url || clip.image_large_url,
          duration: clip.duration,
          tags: clip.tags || clip.metadata?.tags,
        }))
      }
      
      // Structure 2: output.clips (array)
      if (tracks.length === 0 && Array.isArray(taskData.output?.clips)) {
        tracks = taskData.output.clips.map((clip: any) => ({
          id: clip.id || clip.clip_id || Math.random().toString(),
          title: clip.title || 'Generated Track',
          audio_url: clip.audio_url,
          image_url: clip.image_url || clip.image_large_url,
          duration: clip.duration,
          tags: clip.tags,
        }))
      }
      
      // Structure 3: output.audio_url direct
      if (tracks.length === 0 && taskData.output?.audio_url) {
        tracks = [{
          id: taskId,
          title: 'Generated Track',
          audio_url: taskData.output.audio_url,
          image_url: taskData.output.image_url,
          duration: taskData.output.duration,
        }]
      }
      
      // Structure 4: output as array
      if (tracks.length === 0 && Array.isArray(taskData.output)) {
        tracks = taskData.output.map((item: any) => ({
          id: item.id || Math.random().toString(),
          title: item.title || 'Generated Track',
          audio_url: item.audio_url || item.url,
          image_url: item.image_url,
          duration: item.duration,
        }))
      }
      
      // Structure 5: result field
      if (tracks.length === 0 && taskData.result) {
        if (Array.isArray(taskData.result)) {
          tracks = taskData.result.map((item: any) => ({
            id: item.id || Math.random().toString(),
            title: item.title || 'Generated Track',
            audio_url: item.audio_url || item.url,
            image_url: item.image_url,
            duration: item.duration,
          }))
        } else if (taskData.result.audio_url) {
          tracks = [{
            id: taskId,
            title: 'Generated Track',
            audio_url: taskData.result.audio_url,
            image_url: taskData.result.image_url,
          }]
        }
      }

      // Filter out any tracks without audio URLs
      tracks = tracks.filter((track: any) => track.audio_url)
      
      // If still no tracks, return debug info
      if (tracks.length === 0) {
        console.error('Could not parse tracks from response:', JSON.stringify(taskData, null, 2))
        return NextResponse.json({
          status: 'SUCCESS',
          tracks: [],
          debug: {
            message: 'Generation completed but no audio URLs found in response',
            outputKeys: Object.keys(taskData.output || {}),
            resultKeys: Object.keys(taskData.result || {}),
            rawOutput: taskData.output,
          }
        })
      }

      return NextResponse.json({
        status: 'SUCCESS',
        tracks,
      })
    } else if (status === 'failed') {
      return NextResponse.json({
        status: 'FAILED',
        error: taskData.error?.message || taskData.error || 'Generation failed',
      })
    }

    // Still processing
    return NextResponse.json({
      status: status === 'processing' ? 'PROCESSING' : 'PENDING',
      progress: taskData.progress,
    })
  } catch (error) {
    console.error('Status check error:', error)
    return NextResponse.json(
      { error: 'Failed to check status' },
      { status: 500 }
    )
  }
}
