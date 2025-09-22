// 语音识别核心模块

// 扩展Window接口以支持Web Speech API// 全局声明
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// SpeechRecognition 接口定义
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  serviceURI: string;
  grammars: any;
  start(): void;
  stop(): void;
  abort(): void;
  onerror: ((event: any) => void) | null;
  onresult: ((event: any) => void) | null;
  onstart: ((event: any) => void) | null;
  onend: ((event: any) => void) | null;
}

export interface VoiceAnalysisResult {
  transcript: string
  confidence: number
  isFinal: boolean
  detectedKeywords: string[]
  sentiment: 'positive' | 'negative' | 'neutral'
}

export interface SpeechRecognitionResult {
  transcript: string
  confidence: number
  isFinal: boolean
  timestamp: number
}

export interface VoiceAnalysis {
  content: string
  sentiment: 'positive' | 'negative' | 'neutral'
  keywords: string[]
  volume: 'whisper' | 'normal' | 'loud' | 'shouting'
  urgency: 'low' | 'medium' | 'high'
  category: 'conversation' | 'presentation' | 'phone_call' | 'argument' | 'other'
}

// 关键词分类
const KEYWORD_CATEGORIES = {
  meeting: ['会议', '开会', '讨论', '汇报', 'presentation', 'meeting', 'discuss'],
  phone: ['电话', '通话', '喂', 'hello', 'phone', 'call'],
  argument: ['吵架', '争论', '不对', '错了', '生气', 'angry', 'wrong', 'argue'],
  urgent: ['紧急', '急', '快', '马上', 'urgent', 'hurry', 'quick', 'asap'],
  loud_words: ['大声', '安静', '小声', 'quiet', 'loud', 'silence', 'shh']
}

// 音量关键词
const VOLUME_INDICATORS = {
  whisper: ['小声', '悄悄', '轻声', 'whisper', 'quietly'],
  loud: ['大声', '响亮', 'loud', 'loudly'],
  shouting: ['喊', '叫', '吼', 'shout', 'yell', 'scream']
}

export class SpeechRecognitionManager {
  private recognition: SpeechRecognition | null = null
  private isListening = false
  private results: SpeechRecognitionResult[] = []
  private maxResults = 50
  private language = 'zh-CN'
  private fallbackLanguage = 'en-US'
  private continuous = true
  private interimResults = true
  private isAvailable = false

  // 回调函数
  onResult: ((result: VoiceAnalysisResult) => void) | null = null
  onVoiceAnalysis: ((analysis: VoiceAnalysis) => void) | null = null
  onError: ((error: string) => void) | null = null
  onStatusChange: ((status: 'listening' | 'stopped' | 'error') => void) | null = null

  constructor() {
    this.initializeSpeechRecognition()
  }

  private initializeSpeechRecognition() {
    // 检查浏览器支持
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition
    
    if (!SpeechRecognition) {
      console.warn('浏览器不支持语音识别功能')
      this.isAvailable = false
      return
    }

    try {
      this.recognition = new SpeechRecognition()
      this.setupRecognitionConfig()
      this.setupEventHandlers()
      this.isAvailable = true
    } catch (error) {
      console.warn('语音识别初始化失败:', error)
      this.isAvailable = false
    }
  }

  private setupRecognitionConfig() {
    if (!this.recognition) return

    this.recognition.continuous = this.continuous
    this.recognition.interimResults = this.interimResults
    this.recognition.lang = this.language
    this.recognition.maxAlternatives = 3
  }

  private setupEventHandlers() {
    if (!this.recognition) return

    this.recognition.onstart = () => {
      this.isListening = true
      this.onStatusChange?.('listening')
    }

    this.recognition.onend = () => {
      this.isListening = false
      this.onStatusChange?.('stopped')
    }

    this.recognition.onerror = (event: any) => {
      const errorMessage = this.getErrorMessage(event.error)
      
      // 如果是语言不支持错误，尝试降级到英语
      if (event.error === 'language-not-supported' && this.language !== this.fallbackLanguage) {
        console.warn(`语言 ${this.language} 不支持，尝试降级到 ${this.fallbackLanguage}`)
        this.language = this.fallbackLanguage
        this.recognition!.lang = this.fallbackLanguage
        
        // 重新启动识别
        setTimeout(() => {
          if (this.isListening) {
            this.startListening()
          }
        }, 100)
        return
      }
      
      // 对于其他错误，不阻塞应用，只记录警告
      console.warn('语音识别错误:', errorMessage)
      // 不调用 onError 回调，避免阻塞其他功能
      this.onStatusChange?.('error')
    }

    this.recognition.onresult = (event: any) => {
      this.handleRecognitionResult(event)
    }
  }

  private getErrorMessage(error: string): string {
    const errorMessages: Record<string, string> = {
      'no-speech': '未检测到语音输入',
      'audio-capture': '音频捕获失败',
      'not-allowed': '麦克风权限被拒绝',
      'network': '网络连接错误',
      'language-not-supported': '不支持的语言',
      'service-not-allowed': '语音识别服务不可用'
    }
    return errorMessages[error] || `语音识别错误: ${error}`
  }

  private handleRecognitionResult(event: any) {
    let finalTranscript = ''
    let interimTranscript = ''

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      const transcript = result[0].transcript

      if (result.isFinal) {
        finalTranscript += transcript
      } else {
        interimTranscript += transcript
      }
    }

    // 处理最终结果
    if (finalTranscript) {
      const speechResult: SpeechRecognitionResult = {
        transcript: finalTranscript.trim(),
        confidence: event.results[event.results.length - 1][0].confidence || 0.8,
        isFinal: true,
        timestamp: Date.now()
      }

      this.addResult(speechResult)
      const voiceAnalysis = this.analyzeVoiceContent(speechResult.transcript)
      const voiceResult: VoiceAnalysisResult = {
        transcript: speechResult.transcript,
        confidence: speechResult.confidence,
        isFinal: speechResult.isFinal,
        detectedKeywords: voiceAnalysis.keywords,
        sentiment: voiceAnalysis.sentiment
      }
      this.onResult?.(voiceResult)

      // 分析语音内容
      const analysis = this.analyzeVoiceContent(speechResult.transcript)
      this.onVoiceAnalysis?.(analysis)
    }

    // 处理临时结果
    if (interimTranscript) {
      const voiceAnalysis = this.analyzeVoiceContent(interimTranscript.trim())
      const interimResult: VoiceAnalysisResult = {
        transcript: interimTranscript.trim(),
        confidence: 0.5,
        isFinal: false,
        // timestamp: Date.now(),
        detectedKeywords: voiceAnalysis.keywords,
        sentiment: voiceAnalysis.sentiment
      }
      this.onResult?.(interimResult)
    }
  }

  private addResult(result: SpeechRecognitionResult) {
    this.results.unshift(result)
    
    // 限制结果数量
    if (this.results.length > this.maxResults) {
      this.results = this.results.slice(0, this.maxResults)
    }
  }

  // 分析语音内容
  private analyzeVoiceContent(transcript: string): VoiceAnalysis {
   // 语音内容分析逻辑
    
    // 分析情感
    const sentiment = this.analyzeSentiment(transcript)
    
    // 提取关键词
    const keywords = this.extractKeywords(transcript)
    
    // 分析音量
    const volume = this.analyzeVolume(transcript)
    
    // 分析紧急程度
    const urgency = this.analyzeUrgency(transcript, keywords)
    
    // 分类内容
    const category = this.categorizeContent(transcript, keywords)

    return {
      content: transcript,
      sentiment,
      keywords,
      volume,
      urgency,
      category
    }
  }

  private analyzeSentiment(transcript: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = ['好', '棒', '赞', '优秀', '完美', '满意', '开心', '高兴']
    const negativeWords = ['差', '糟', '烂', '讨厌', '愤怒', '生气', '不满', '失望']
    
    let positiveCount = 0
    let negativeCount = 0
    
    positiveWords.forEach(word => {
      if (transcript.toLowerCase().includes(word)) {
        positiveCount++
      }
    })
    
    negativeWords.forEach(word => {
      if (transcript.toLowerCase().includes(word)) {
        negativeCount++
      }
    })
    
    if (positiveCount > negativeCount) return 'positive'
    if (negativeCount > positiveCount) return 'negative'
    return 'neutral'
  }

  private extractKeywords(transcript: string): string[] {
    const keywords: string[] = []
    const lowerTranscript = transcript.toLowerCase()
    
    Object.values(KEYWORD_CATEGORIES).flat().forEach(keyword => {
      if (lowerTranscript.includes(keyword.toLowerCase())) {
        keywords.push(keyword)
      }
    })
    
    return [...new Set(keywords)] // 去重
  }

  private analyzeVolume(transcript: string): 'whisper' | 'normal' | 'loud' | 'shouting' {
    const lowerTranscript = transcript.toLowerCase()
    
    // 检查音量指示词
    for (const [volume, indicators] of Object.entries(VOLUME_INDICATORS)) {
      for (const indicator of indicators) {
        if (lowerTranscript.includes(indicator.toLowerCase())) {
          return volume as 'whisper' | 'loud' | 'shouting'
        }
      }
    }
    
    // 基于标点符号和大写字母判断
    const exclamationCount = (transcript.match(/[!！]/g) || []).length
    const questionCount = (transcript.match(/[?？]/g) || []).length
    const upperCaseRatio = (transcript.match(/[A-Z]/g) || []).length / transcript.length
    
    if (exclamationCount > 2 || upperCaseRatio > 0.3) {
      return 'shouting'
    }
    
    if (exclamationCount > 0 || questionCount > 1) {
      return 'loud'
    }
    
    return 'normal'
  }

  private analyzeUrgency(transcript: string, keywords: string[]): 'low' | 'medium' | 'high' {
    const urgentKeywords = KEYWORD_CATEGORIES.urgent
    const hasUrgentKeywords = keywords.some(keyword => 
      urgentKeywords.includes(keyword.toLowerCase())
    )
    
    if (hasUrgentKeywords) return 'high'
    
    // 基于语音特征判断
    const exclamationCount = (transcript.match(/[!！]/g) || []).length
    const questionCount = (transcript.match(/[?？]/g) || []).length
    
    if (exclamationCount > 1 || questionCount > 2) {
      return 'medium'
    }
    
    return 'low'
  }

  private categorizeContent(_transcript: string, keywords: string[]): VoiceAnalysis['category'] {
    // 检查会议相关
    if (keywords.some(k => KEYWORD_CATEGORIES.meeting.includes(k.toLowerCase()))) {
      return 'presentation'
    }
    
    // 检查电话相关
    if (keywords.some(k => KEYWORD_CATEGORIES.phone.includes(k.toLowerCase()))) {
      return 'phone_call'
    }
    
    // 检查争论相关
    if (keywords.some(k => KEYWORD_CATEGORIES.argument.includes(k.toLowerCase()))) {
      return 'argument'
    }
    
    // 默认为对话
    return 'conversation'
  }

  // 公共方法
  async startListening(): Promise<boolean> {
    if (!this.recognition || !this.isAvailable) {
      console.warn('语音识别不可用，跳过启动')
      return false
    }

    if (this.isListening) {
      return true
    }

    try {
      this.recognition.start()
      return true
    } catch (error) {
      console.warn('启动语音识别失败:', error)
      return false
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop()
      } catch (error) {
        console.warn('停止语音识别失败:', error)
      }
    }
  }

  // 检查语音识别是否可用
  isRecognitionAvailable(): boolean {
    return this.isAvailable
  }

  // 销毁方法
  dispose() {
    this.stopListening()
    this.recognition = null
    this.isAvailable = false
  }

  // 配置方法
  setLanguage(language: string) {
    this.language = language
    if (this.recognition) {
      this.recognition.lang = language
    }
  }

  setContinuous(continuous: boolean) {
    this.continuous = continuous
    if (this.recognition) {
      this.recognition.continuous = continuous
    }
  }

  setInterimResults(interimResults: boolean) {
    this.interimResults = interimResults
    if (this.recognition) {
      this.recognition.interimResults = interimResults
    }
  }

  // 获取结果
  getResults(): SpeechRecognitionResult[] {
    return [...this.results]
  }

  getLatestResult(): SpeechRecognitionResult | null {
    return this.results.length > 0 ? this.results[0] : null
  }

  clearResults() {
    this.results = []
  }

  // 状态查询
  isSupported(): boolean {
    return this.recognition !== null
  }

  getStatus(): 'listening' | 'stopped' | 'unavailable' {
    if (!this.recognition) return 'unavailable'
    return this.isListening ? 'listening' : 'stopped'
  }

  // 统计信息
  getStatistics(): {
    totalResults: number
    averageConfidence: number
    languageDistribution: Record<string, number>
    categoryDistribution: Record<string, number>
  } {
    const totalResults = this.results.length
    
    if (totalResults === 0) {
      return {
        totalResults: 0,
        averageConfidence: 0,
        languageDistribution: {},
        categoryDistribution: {}
      }
    }

    const totalConfidence = this.results.reduce((sum, result) => sum + result.confidence, 0)
    const averageConfidence = totalConfidence / totalResults

    // 这里可以添加更复杂的统计逻辑
    return {
      totalResults,
      averageConfidence,
      languageDistribution: { [this.language]: totalResults },
      categoryDistribution: { conversation: totalResults } // 简化版本
    }
  }


}

// 语音识别工具函数
export const speechUtils = {
  // 检查浏览器支持
  isSupported(): boolean {
    return !!(window.SpeechRecognition || (window as any).webkitSpeechRecognition)
  },

  // 获取支持的语言列表
  getSupportedLanguages(): string[] {
    return [
      'zh-CN', // 中文（简体）
      'zh-TW', // 中文（繁体）
      'en-US', // 英语（美国）
      'en-GB', // 英语（英国）
      'ja-JP', // 日语
      'ko-KR', // 韩语
      'fr-FR', // 法语
      'de-DE', // 德语
      'es-ES', // 西班牙语
      'it-IT', // 意大利语
      'pt-BR', // 葡萄牙语（巴西）
      'ru-RU'  // 俄语
    ]
  },

  // 请求麦克风权限
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      return true
    } catch (error) {
      console.error('麦克风权限请求失败:', error)
      return false
    }
  }
}