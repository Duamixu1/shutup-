// 音频处理核心模块
export interface AudioAnalysisResult {
  decibel: number
  frequency: number[]
  soundType: string
  confidence: number
}

export interface SoundClassification {
  id: string
  name: string
  frequencyRange: [number, number]
  characteristics: string[]
}

// 声音分类定义
export const SOUND_CLASSIFICATIONS: SoundClassification[] = [
  {
    id: 'human_voice',
    name: '人声',
    frequencyRange: [85, 255], // 基频范围
    characteristics: ['harmonic', 'formant']
  },
  {
    id: 'keyboard',
    name: '键盘声',
    frequencyRange: [1000, 8000],
    characteristics: ['percussive', 'short_duration']
  },
  {
    id: 'footsteps',
    name: '脚步声',
    frequencyRange: [20, 200],
    characteristics: ['rhythmic', 'low_frequency']
  },
  {
    id: 'phone_ring',
    name: '电话铃声',
    frequencyRange: [440, 1760],
    characteristics: ['periodic', 'pure_tone']
  },
  {
    id: 'door_slam',
    name: '关门声',
    frequencyRange: [50, 500],
    characteristics: ['impulsive', 'broadband']
  }
]

export class AudioProcessor {
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private microphone: MediaStreamAudioSourceNode | null = null
  private dataArray: Uint8Array | null = null
  private frequencyData: Uint8Array | null = null
  private isProcessing = false
  private animationFrame: number | null = null
  
  // 回调函数
  onAudioAnalysis: ((result: AudioAnalysisResult) => void) | null = null

  constructor() {
    this.initializeAudioContext()
  }

  private initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      this.analyser = this.audioContext.createAnalyser()
      
      // 配置分析器
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.8
      
      const bufferLength = this.analyser.frequencyBinCount
      this.dataArray = new Uint8Array(new ArrayBuffer(bufferLength))
      this.frequencyData = new Uint8Array(new ArrayBuffer(bufferLength))
    } catch (error) {
      console.error('音频上下文初始化失败:', error)
    }
  }

  async startMicrophoneCapture(): Promise<boolean> {
    try {
      if (!this.audioContext || !this.analyser) {
        throw new Error('音频上下文未初始化')
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        }
      })

      this.microphone = this.audioContext.createMediaStreamSource(stream)
      this.microphone.connect(this.analyser)
      
      this.isProcessing = true
      this.processAudio()
      
      return true
    } catch (error) {
      console.error('麦克风访问失败:', error)
      return false
    }
  }

  stopCapture() {
    this.isProcessing = false
    
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame)
      this.animationFrame = null
    }
    
    if (this.microphone) {
      this.microphone.disconnect()
      this.microphone = null
    }
  }

  private processAudio() {
    if (!this.isProcessing || !this.analyser || !this.dataArray || !this.frequencyData) {
      return
    }

    // 获取时域和频域数据
    if (this.dataArray && this.frequencyData) {
      this.analyser.getByteTimeDomainData(this.dataArray as any)
      this.analyser.getByteFrequencyData(this.frequencyData as any)
    }

    // 计算分贝值
    const decibel = this.calculateDecibel(this.dataArray)
    
    // 分析频谱特征
    const frequencyAnalysis = this.analyzeFrequency(this.frequencyData)
    
    // 声音分类
    const soundType = this.classifySound(frequencyAnalysis, decibel)
    
    // 触发回调
    if (this.onAudioAnalysis) {
      this.onAudioAnalysis({
        decibel,
        frequency: Array.from(this.frequencyData),
        soundType: soundType.id,
        confidence: soundType.confidence
      })
    }

    this.animationFrame = requestAnimationFrame(() => this.processAudio())
  }

  private calculateDecibel(timeData: Uint8Array): number {
    let sum = 0
    for (let i = 0; i < timeData.length; i++) {
      const sample = (timeData[i] - 128) / 128
      sum += sample * sample
    }
    
    const rms = Math.sqrt(sum / timeData.length)
    const decibel = 20 * Math.log10(rms + 1e-10) // 避免log(0)
    
    // 标准化到合理范围 (0-100 dB)
    return Math.max(0, Math.min(100, decibel + 60))
  }

  private analyzeFrequency(frequencyData: Uint8Array) {
    const sampleRate = this.audioContext?.sampleRate || 44100
    const nyquist = sampleRate / 2
    const binSize = nyquist / frequencyData.length
    
    const analysis = {
      dominantFrequency: 0,
      spectralCentroid: 0,
      spectralRolloff: 0,
      zeroCrossingRate: 0,
      energyDistribution: [] as number[]
    }
    
    // 找到主导频率
    let maxMagnitude = 0
    let maxIndex = 0
    for (let i = 0; i < frequencyData.length; i++) {
      if (frequencyData[i] > maxMagnitude) {
        maxMagnitude = frequencyData[i]
        maxIndex = i
      }
    }
    analysis.dominantFrequency = maxIndex * binSize
    
    // 计算频谱质心
    let weightedSum = 0
    let magnitudeSum = 0
    for (let i = 0; i < frequencyData.length; i++) {
      const frequency = i * binSize
      const magnitude = frequencyData[i]
      weightedSum += frequency * magnitude
      magnitudeSum += magnitude
    }
    analysis.spectralCentroid = magnitudeSum > 0 ? weightedSum / magnitudeSum : 0
    
    // 计算能量分布（分为低、中、高频段）
    const lowEnd = Math.floor(frequencyData.length * 0.1)
    const midEnd = Math.floor(frequencyData.length * 0.5)
    
    let lowEnergy = 0, midEnergy = 0, highEnergy = 0
    
    for (let i = 0; i < lowEnd; i++) {
      lowEnergy += frequencyData[i]
    }
    for (let i = lowEnd; i < midEnd; i++) {
      midEnergy += frequencyData[i]
    }
    for (let i = midEnd; i < frequencyData.length; i++) {
      highEnergy += frequencyData[i]
    }
    
    const totalEnergy = lowEnergy + midEnergy + highEnergy
    if (totalEnergy > 0) {
      analysis.energyDistribution = [
        lowEnergy / totalEnergy,
        midEnergy / totalEnergy,
        highEnergy / totalEnergy
      ]
    }
    
    return analysis
  }

  private classifySound(analysis: any, decibel: number): { id: string; confidence: number } {
    if (decibel < 30) {
      return { id: 'silence', confidence: 0.9 }
    }
    
    let bestMatch = { id: 'unknown', confidence: 0 }
    
    for (const classification of SOUND_CLASSIFICATIONS) {
      let confidence = 0
      
      // 基于主导频率的匹配
      const [minFreq, maxFreq] = classification.frequencyRange
      if (analysis.dominantFrequency >= minFreq && analysis.dominantFrequency <= maxFreq) {
        confidence += 0.4
      }
      
      // 基于特征的匹配
      switch (classification.id) {
        case 'human_voice':
          // 人声通常在中频有较强能量，且有谐波结构
          if (analysis.energyDistribution[1] > 0.4 && analysis.spectralCentroid > 200 && analysis.spectralCentroid < 2000) {
            confidence += 0.3
          }
          break
          
        case 'keyboard':
          // 键盘声通常是短促的高频脉冲
          if (analysis.energyDistribution[2] > 0.3 && decibel > 40) {
            confidence += 0.3
          }
          break
          
        case 'footsteps':
          // 脚步声通常是低频的节奏性声音
          if (analysis.energyDistribution[0] > 0.5) {
            confidence += 0.3
          }
          break
          
        case 'phone_ring':
          // 电话铃声通常是纯音调，频率稳定
          if (analysis.dominantFrequency > 400 && analysis.dominantFrequency < 2000) {
            confidence += 0.3
          }
          break
          
        case 'door_slam':
          // 关门声通常是宽频带的冲击声
          if (decibel > 60 && analysis.energyDistribution[0] > 0.3) {
            confidence += 0.3
          }
          break
      }
      
      if (confidence > bestMatch.confidence) {
        bestMatch = { id: classification.id, confidence }
      }
    }
    
    return bestMatch
  }

  // 处理上传的音频文件
  async processAudioFile(file: File): Promise<AudioAnalysisResult[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = async (e) => {
        try {
          if (!this.audioContext) {
            throw new Error('音频上下文未初始化')
          }
          
          const arrayBuffer = e.target?.result as ArrayBuffer
          const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
          
          const results: AudioAnalysisResult[] = []
          const channelData = audioBuffer.getChannelData(0)
          const sampleRate = audioBuffer.sampleRate
          const windowSize = 2048
          const hopSize = windowSize / 2
          
          // 分段分析音频
          for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
            const window = channelData.slice(i, i + windowSize)
            const fftResult = this.performFFT(window)
            const decibel = this.calculateDecibelFromSamples(window)
            
            // 简化的频谱分析
            const analysis = {
              dominantFrequency: this.findDominantFrequency(fftResult, sampleRate),
              spectralCentroid: 0,
              spectralRolloff: 0,
              zeroCrossingRate: 0,
              energyDistribution: this.calculateEnergyDistribution(fftResult)
            }
            
            const soundType = this.classifySound(analysis, decibel)
            
            results.push({
              decibel,
              frequency: fftResult,
              soundType: soundType.id,
              confidence: soundType.confidence
            })
          }
          
          resolve(results)
        } catch (error) {
          reject(error)
        }
      }
      
      reader.onerror = () => reject(new Error('文件读取失败'))
      reader.readAsArrayBuffer(file)
    })
  }

  private performFFT(samples: Float32Array): number[] {
    // 简化的FFT实现（实际项目中建议使用专业的FFT库）
    const N = samples.length
    const result = new Array(N / 2).fill(0)
    
    for (let k = 0; k < N / 2; k++) {
      let real = 0, imag = 0
      for (let n = 0; n < N; n++) {
        const angle = -2 * Math.PI * k * n / N
        real += samples[n] * Math.cos(angle)
        imag += samples[n] * Math.sin(angle)
      }
      result[k] = Math.sqrt(real * real + imag * imag)
    }
    
    return result
  }

  private calculateDecibelFromSamples(samples: Float32Array): number {
    let sum = 0
    for (let i = 0; i < samples.length; i++) {
      sum += samples[i] * samples[i]
    }
    const rms = Math.sqrt(sum / samples.length)
    return Math.max(0, Math.min(100, 20 * Math.log10(rms + 1e-10) + 60))
  }

  private findDominantFrequency(fftResult: number[], sampleRate: number): number {
    let maxIndex = 0
    let maxValue = 0
    
    for (let i = 0; i < fftResult.length; i++) {
      if (fftResult[i] > maxValue) {
        maxValue = fftResult[i]
        maxIndex = i
      }
    }
    
    return (maxIndex * sampleRate) / (2 * fftResult.length)
  }

  private calculateEnergyDistribution(fftResult: number[]): number[] {
    const lowEnd = Math.floor(fftResult.length * 0.1)
    const midEnd = Math.floor(fftResult.length * 0.5)
    
    let lowEnergy = 0, midEnergy = 0, highEnergy = 0
    
    for (let i = 0; i < lowEnd; i++) {
      lowEnergy += fftResult[i]
    }
    for (let i = lowEnd; i < midEnd; i++) {
      midEnergy += fftResult[i]
    }
    for (let i = midEnd; i < fftResult.length; i++) {
      highEnergy += fftResult[i]
    }
    
    const totalEnergy = lowEnergy + midEnergy + highEnergy
    if (totalEnergy > 0) {
      return [
        lowEnergy / totalEnergy,
        midEnergy / totalEnergy,
        highEnergy / totalEnergy
      ]
    }
    
    return [0, 0, 0]
  }

  dispose() {
    this.stopCapture()
    
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
    }
  }
}