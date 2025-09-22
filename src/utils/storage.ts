// 本地存储管理模块
export interface UserSettings {
  audioSource: 'microphone' | 'file'
  sensitivity: number
  sampleRate: number
  updateFrequency: number
  fftSize: number
  responseIntensity: 'mild' | 'moderate' | 'intense'
  thresholds: {
    [soundType: string]: {
      threshold: number
      enabled: boolean
    }
  }
  globalVolumeThreshold: number
  cooldownPeriod: number
  enabledCategories: string[]
  language: string
}

export interface DetectionRecord {
  id: string
  timestamp: number
  soundType: string
  decibel: number
  duration: number
  confidence: number
  exceeded: boolean
  response?: string
  speechContent?: string
}

export interface SessionStats {
  startTime: number
  endTime?: number
  totalDetections: number
  exceedanceCount: number
  averageDecibel: number
  dominantSoundType: string
  responseCount: number
}

// 默认设置
const DEFAULT_SETTINGS: UserSettings = {
  audioSource: 'microphone',
  sensitivity: 50,
  sampleRate: 44100,
  updateFrequency: 1000,
  fftSize: 2048,
  responseIntensity: 'moderate',
  thresholds: {
    human_voice: { threshold: 60, enabled: true },
    keyboard: { threshold: 50, enabled: true },
    footsteps: { threshold: 55, enabled: true },
    phone_ring: { threshold: 70, enabled: true },
    door_slam: { threshold: 65, enabled: true }
  },
  globalVolumeThreshold: 60,
  cooldownPeriod: 5000,
  enabledCategories: ['human_voice', 'keyboard', 'footsteps', 'phone_ring', 'door_slam'],
  language: 'zh-CN'
}

// 存储键名
const STORAGE_KEYS = {
  SETTINGS: 'noise_radar_settings',
  DETECTION_HISTORY: 'noise_radar_detection_history',
  SESSION_STATS: 'noise_radar_session_stats',
  USER_PREFERENCES: 'noise_radar_user_preferences'
}

export class StorageManager {
  private static instance: StorageManager
  private settings: UserSettings
  private detectionHistory: DetectionRecord[] = []
  private sessionStats: SessionStats[] = []
  private maxHistorySize = 1000 // 最大历史记录数
  private maxSessionStats = 50 // 最大会话统计数

  private constructor() {
    this.settings = this.loadSettings()
    this.detectionHistory = this.loadDetectionHistory()
    this.sessionStats = this.loadSessionStats()
  }

  // 单例模式
  static getInstance(): StorageManager {
    if (!StorageManager.instance) {
      StorageManager.instance = new StorageManager()
    }
    return StorageManager.instance
  }

  // 加载用户设置
  private loadSettings(): UserSettings {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS)
      if (stored) {
        const parsed = JSON.parse(stored)
        // 合并默认设置，确保新增的设置项有默认值
        return { ...DEFAULT_SETTINGS, ...parsed }
      }
    } catch (error) {
      console.error('加载设置失败:', error)
    }
    return { ...DEFAULT_SETTINGS }
  }

  // 保存用户设置
  saveSettings(settings: Partial<UserSettings>) {
    try {
      this.settings = { ...this.settings, ...settings }
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings))
      return true
    } catch (error) {
      console.error('保存设置失败:', error)
      return false
    }
  }

  // 获取用户设置
  getSettings(): UserSettings {
    return { ...this.settings }
  }

  // 重置设置为默认值
  resetSettings() {
    this.settings = { ...DEFAULT_SETTINGS }
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings))
  }

  // 加载检测历史
  private loadDetectionHistory(): DetectionRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.DETECTION_HISTORY)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch (error) {
      console.error('加载检测历史失败:', error)
    }
    return []
  }

  // 添加检测记录
  addDetectionRecord(record: Omit<DetectionRecord, 'id' | 'timestamp'>) {
    const detectionRecord: DetectionRecord = {
      id: this.generateId(),
      timestamp: Date.now(),
      ...record
    }

    this.detectionHistory.unshift(detectionRecord)
    
    // 限制历史记录数量
    if (this.detectionHistory.length > this.maxHistorySize) {
      this.detectionHistory = this.detectionHistory.slice(0, this.maxHistorySize)
    }

    this.saveDetectionHistory()
    return detectionRecord
  }

  // 保存检测历史
  private saveDetectionHistory() {
    try {
      localStorage.setItem(STORAGE_KEYS.DETECTION_HISTORY, JSON.stringify(this.detectionHistory))
    } catch (error) {
      console.error('保存检测历史失败:', error)
    }
  }

  // 获取检测历史
  getDetectionHistory(limit?: number): DetectionRecord[] {
    if (limit) {
      return this.detectionHistory.slice(0, limit)
    }
    return [...this.detectionHistory]
  }

  // 按条件筛选检测历史
  filterDetectionHistory(filters: {
    soundType?: string
    startTime?: number
    endTime?: number
    minDecibel?: number
    maxDecibel?: number
    exceeded?: boolean
  }): DetectionRecord[] {
    return this.detectionHistory.filter(record => {
      if (filters.soundType && record.soundType !== filters.soundType) {
        return false
      }
      if (filters.startTime && record.timestamp < filters.startTime) {
        return false
      }
      if (filters.endTime && record.timestamp > filters.endTime) {
        return false
      }
      if (filters.minDecibel && record.decibel < filters.minDecibel) {
        return false
      }
      if (filters.maxDecibel && record.decibel > filters.maxDecibel) {
        return false
      }
      if (filters.exceeded !== undefined && record.exceeded !== filters.exceeded) {
        return false
      }
      return true
    })
  }

  // 清除检测历史
  clearDetectionHistory() {
    this.detectionHistory = []
    localStorage.removeItem(STORAGE_KEYS.DETECTION_HISTORY)
  }

  // 加载会话统计
  private loadSessionStats(): SessionStats[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SESSION_STATS)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch (error) {
      console.error('加载会话统计失败:', error)
    }
    return []
  }

  // 开始新会话
  startSession(): SessionStats {
    const session: SessionStats = {
      startTime: Date.now(),
      totalDetections: 0,
      exceedanceCount: 0,
      averageDecibel: 0,
      dominantSoundType: '',
      responseCount: 0
    }

    this.sessionStats.unshift(session)
    
    // 限制会话统计数量
    if (this.sessionStats.length > this.maxSessionStats) {
      this.sessionStats = this.sessionStats.slice(0, this.maxSessionStats)
    }

    this.saveSessionStats()
    return session
  }

  // 更新当前会话统计
  updateCurrentSession(updates: Partial<SessionStats>) {
    if (this.sessionStats.length > 0) {
      this.sessionStats[0] = { ...this.sessionStats[0], ...updates }
      this.saveSessionStats()
    }
  }

  // 结束当前会话
  endCurrentSession() {
    if (this.sessionStats.length > 0) {
      this.sessionStats[0].endTime = Date.now()
      this.saveSessionStats()
    }
  }

  // 保存会话统计
  private saveSessionStats() {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSION_STATS, JSON.stringify(this.sessionStats))
    } catch (error) {
      console.error('保存会话统计失败:', error)
    }
  }

  // 获取会话统计
  getSessionStats(): SessionStats[] {
    return [...this.sessionStats]
  }

  // 获取当前会话
  getCurrentSession(): SessionStats | null {
    return this.sessionStats.length > 0 ? { ...this.sessionStats[0] } : null
  }

  // 生成统计报告
  generateReport(days: number = 7): {
    totalSessions: number
    totalDetections: number
    totalExceedances: number
    averageSessionDuration: number
    mostCommonSoundType: string
    peakDecibelLevel: number
    dailyStats: Array<{
      date: string
      detections: number
      exceedances: number
      averageDecibel: number
    }>
  } {
    const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000)
    const recentHistory = this.detectionHistory.filter(record => record.timestamp > cutoffTime)
    const recentSessions = this.sessionStats.filter(session => session.startTime > cutoffTime)

    // 统计声音类型
    const soundTypeCounts: Record<string, number> = {}
    let totalDecibel = 0
    let peakDecibel = 0
    let totalExceedances = 0

    recentHistory.forEach(record => {
      soundTypeCounts[record.soundType] = (soundTypeCounts[record.soundType] || 0) + 1
      totalDecibel += record.decibel
      peakDecibel = Math.max(peakDecibel, record.decibel)
      if (record.exceeded) {
        totalExceedances++
      }
    })

    // 找出最常见的声音类型
    const mostCommonSoundType = Object.entries(soundTypeCounts)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || ''

    // 计算平均会话时长
    const completedSessions = recentSessions.filter(session => session.endTime)
    const averageSessionDuration = completedSessions.length > 0
      ? completedSessions.reduce((sum, session) => 
          sum + (session.endTime! - session.startTime), 0) / completedSessions.length
      : 0

    // 按日期统计
    const dailyStats: Record<string, {
      detections: number
      exceedances: number
      totalDecibel: number
      count: number
    }> = {}

    recentHistory.forEach(record => {
      const date = new Date(record.timestamp).toISOString().split('T')[0]
      if (!dailyStats[date]) {
        dailyStats[date] = { detections: 0, exceedances: 0, totalDecibel: 0, count: 0 }
      }
      dailyStats[date].detections++
      dailyStats[date].totalDecibel += record.decibel
      dailyStats[date].count++
      if (record.exceeded) {
        dailyStats[date].exceedances++
      }
    })

    const dailyStatsArray = Object.entries(dailyStats).map(([date, stats]) => ({
      date,
      detections: stats.detections,
      exceedances: stats.exceedances,
      averageDecibel: stats.count > 0 ? stats.totalDecibel / stats.count : 0
    })).sort((a, b) => a.date.localeCompare(b.date))

    return {
      totalSessions: recentSessions.length,
      totalDetections: recentHistory.length,
      totalExceedances,
      averageSessionDuration,
      mostCommonSoundType,
      peakDecibelLevel: peakDecibel,
      dailyStats: dailyStatsArray
    }
  }

  // 导出数据
  exportData(): {
    settings: UserSettings
    detectionHistory: DetectionRecord[]
    sessionStats: SessionStats[]
    exportTime: number
  } {
    return {
      settings: this.getSettings(),
      detectionHistory: this.getDetectionHistory(),
      sessionStats: this.getSessionStats(),
      exportTime: Date.now()
    }
  }

  // 导入数据
  importData(data: {
    settings?: UserSettings
    detectionHistory?: DetectionRecord[]
    sessionStats?: SessionStats[]
  }): boolean {
    try {
      if (data.settings) {
        this.saveSettings(data.settings)
      }
      if (data.detectionHistory) {
        this.detectionHistory = data.detectionHistory
        this.saveDetectionHistory()
      }
      if (data.sessionStats) {
        this.sessionStats = data.sessionStats
        this.saveSessionStats()
      }
      return true
    } catch (error) {
      console.error('导入数据失败:', error)
      return false
    }
  }

  // 清除所有数据
  clearAllData() {
    this.settings = { ...DEFAULT_SETTINGS }
    this.detectionHistory = []
    this.sessionStats = []
    
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key)
    })
  }

  // 生成唯一ID
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  // 获取存储使用情况
  getStorageUsage(): {
    used: number
    total: number
    percentage: number
    breakdown: Record<string, number>
  } {
    const breakdown: Record<string, number> = {}
    let totalUsed = 0

    Object.entries(STORAGE_KEYS).forEach(([name, key]) => {
      const item = localStorage.getItem(key)
      const size = item ? new Blob([item]).size : 0
      breakdown[name] = size
      totalUsed += size
    })

    // 估算总可用空间（通常为5-10MB）
    const estimatedTotal = 5 * 1024 * 1024 // 5MB
    
    return {
      used: totalUsed,
      total: estimatedTotal,
      percentage: (totalUsed / estimatedTotal) * 100,
      breakdown
    }
  }
}