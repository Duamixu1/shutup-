import { useState, useEffect } from 'react'
import { StorageManager } from '../utils/storage'
import { SarcasticResponseGenerator } from '../utils/sarcasticResponses'
import type { DetectionRecord, UserSettings } from '../utils/storage'

interface SoundType {
  id: string
  name: string
  threshold: number
  enabled: boolean
  icon: string
}

const SoundManagement = () => {
  const [soundTypes, setSoundTypes] = useState<SoundType[]>([
    { id: 'human_voice', name: '人声', threshold: 60, enabled: true, icon: '🗣️' },
    { id: 'keyboard', name: '键盘声', threshold: 50, enabled: true, icon: '⌨️' },
    { id: 'footsteps', name: '脚步声', threshold: 55, enabled: true, icon: '👣' },
    { id: 'phone_ring', name: '电话铃声', threshold: 70, enabled: true, icon: '📞' },
    { id: 'door_slam', name: '关门声', threshold: 65, enabled: true, icon: '🚪' },
  ])

  const [historyData, setHistoryData] = useState<DetectionRecord[]>([])
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [responseStyle, setResponseStyle] = useState<'mild' | 'moderate' | 'intense'>('moderate')
  const [globalThreshold, setGlobalThreshold] = useState(60)
  const [isLoading, setIsLoading] = useState(true)

  const storageManager = StorageManager.getInstance()
  const responseGenerator = new SarcasticResponseGenerator()

  useEffect(() => {
    loadData()
    
    // 设置定时刷新历史记录，每3秒刷新一次
    const refreshInterval = setInterval(() => {
      const newHistory = storageManager.getDetectionHistory()
      setHistoryData(newHistory)
    }, 3000)
    
    // 清理定时器
    return () => {
      clearInterval(refreshInterval)
    }
  }, [])

  const loadData = async () => {
    try {
      const userSettings = storageManager.getSettings()
      const history = storageManager.getDetectionHistory()
      
      setSettings(userSettings)
      setHistoryData(history)
      
      if (userSettings) {
        setResponseStyle(userSettings.responseIntensity)
        setGlobalThreshold(userSettings.globalVolumeThreshold)
        
        // 更新声音类型的阈值
        setSoundTypes(prev => prev.map(sound => ({
          ...sound,
          threshold: userSettings.thresholds[sound.id]?.threshold || sound.threshold,
          enabled: userSettings.enabledCategories.includes(sound.id)
        })))
      }
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const updateSoundType = (id: string, updates: Partial<SoundType>) => {
    setSoundTypes(prev => prev.map(sound => 
      sound.id === id ? { ...sound, ...updates } : sound
    ))
    
    // 保存到本地存储
    if (settings) {
      const updatedSettings = { ...settings }
      
      if ('threshold' in updates) {
        updatedSettings.thresholds = {
          ...updatedSettings.thresholds,
          [id]: {
            threshold: updates.threshold!,
            enabled: updatedSettings.thresholds[id]?.enabled || true
          }
        }
      }
      
      if ('enabled' in updates) {
        if (updates.enabled) {
          updatedSettings.enabledCategories = [...updatedSettings.enabledCategories.filter((cat: string) => cat !== id), id]
        } else {
          updatedSettings.enabledCategories = updatedSettings.enabledCategories.filter((cat: string) => cat !== id)
        }
      }
      
      storageManager.saveSettings(updatedSettings)
      setSettings(updatedSettings)
    }
  }

  const updateResponseStyle = (style: 'mild' | 'moderate' | 'intense') => {
    setResponseStyle(style)
    responseGenerator.updateResponseIntensity(style)
    
    if (settings) {
      const updatedSettings = { ...settings, responseIntensity: style }
      storageManager.saveSettings(updatedSettings)
      setSettings(updatedSettings)
    }
  }

  const updateGlobalThreshold = (threshold: number) => {
    setGlobalThreshold(threshold)
    
    if (settings) {
      const updatedSettings = { ...settings, globalVolumeThreshold: threshold }
      storageManager.saveSettings(updatedSettings)
      setSettings(updatedSettings)
    }
  }

  const clearHistory = () => {
    storageManager.clearDetectionHistory()
    setHistoryData([])
  }

  const exportHistory = () => {
    const data = storageManager.exportData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `noise-radar-data-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const formatDuration = (duration: number) => {
    if (duration < 60) {
      return `${Math.round(duration)}秒`
    } else {
      const minutes = Math.floor(duration / 60)
      const seconds = Math.round(duration % 60)
      return `${minutes}分${seconds}秒`
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 声音分类器 */}
      <div className="card">
        <h2 className="text-2xl font-bold text-white mb-6">声音分类管理</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {soundTypes.map((sound) => (
            <div key={sound.id} className="bg-gray-700 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{sound.icon}</span>
                  <h3 className="text-lg font-medium text-white">{sound.name}</h3>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sound.enabled}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateSoundType(sound.id, { enabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent-600"></div>
                </label>
              </div>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    阈值: {sound.threshold} dB
                  </label>
                  <input
                    type="range"
                    min="30"
                    max="100"
                    value={sound.threshold}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateSoundType(sound.id, { threshold: parseInt(e.target.value) })}
                    className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
                  />
                </div>
                
                <div className="flex justify-between text-xs text-gray-400">
                  <span>安静</span>
                  <span>适中</span>
                  <span>嘈杂</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 过滤规则 */}
      <div className="card">
        <h3 className="text-xl font-bold text-white mb-4">过滤规则</h3>
        <div className="bg-gray-700 rounded-lg p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                戏谑回应风格
              </label>
              <select 
                value={responseStyle}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => updateResponseStyle(e.target.value as 'mild' | 'moderate' | 'intense')}
                className="w-full bg-gray-600 border border-gray-500 text-white rounded-lg px-3 py-2"
              >
                <option value="mild">温和 😊</option>
                <option value="moderate">适中 😏</option>
                <option value="intense">激烈 😤</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                全局音量阈值: {globalThreshold} dB
              </label>
              <input
                type="range"
                min="40"
                max="90"
                value={globalThreshold}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateGlobalThreshold(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>40 dB</span>
                <span>90 dB</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 历史记录 */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">检测历史</h3>
          <div className="flex space-x-2">
            <button
              onClick={exportHistory}
              className="px-4 py-2 bg-accent-600 hover:bg-accent-700 text-white rounded-lg text-sm transition-colors"
            >
              导出数据
            </button>
            <button
              onClick={clearHistory}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
            >
              清空历史
            </button>
          </div>
        </div>
        
        {historyData.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>暂无检测记录</p>
            <p className="text-sm mt-2">开始监听后，检测到的声音将显示在这里</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="pb-3 text-gray-300">时间</th>
                  <th className="pb-3 text-gray-300">声音类型</th>
                  <th className="pb-3 text-gray-300">分贝值</th>
                  <th className="pb-3 text-gray-300">持续时间</th>
                  <th className="pb-3 text-gray-300">置信度</th>
                  <th className="pb-3 text-gray-300">状态</th>
                </tr>
              </thead>
              <tbody>
                {historyData.slice(-20).reverse().map((record, index) => (
                  <tr key={record.id || index} className="border-b border-gray-700">
                    <td className="py-3 text-gray-300">{formatTime(record.timestamp)}</td>
                    <td className="py-3 text-white">
                      <div className="flex items-center space-x-2">
                        <span>{record.soundType}</span>
                        {record.speechContent && (
                          <span className="text-xs text-gray-400 bg-gray-700 px-2 py-1 rounded">
                            "{record.speechContent.substring(0, 20)}..."
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3">
                      <span className={`font-medium ${
                        record.decibel > globalThreshold ? 'text-red-400' : 'text-accent-400'
                      }`}>
                        {record.decibel.toFixed(1)} dB
                      </span>
                    </td>
                    <td className="py-3 text-gray-300">{formatDuration(record.duration)}</td>
                    <td className="py-3">
                      <span className={`text-sm ${
                        record.confidence > 0.8 ? 'text-green-400' :
                        record.confidence > 0.6 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {(record.confidence * 100).toFixed(0)}%
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        record.decibel > globalThreshold 
                          ? 'bg-red-900 text-red-300' 
                          : 'bg-green-900 text-green-300'
                      }`}>
                        {record.decibel > globalThreshold ? '超阈值' : '正常'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default SoundManagement